---
phase: 261210-ptw
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
  - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
  - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
autonomous: true
requirements: [261210-ptw]
estimate:
  tokens: 30000
  raw_tokens: 45000
  tasks: 3
  confidence: high

must_haves:
  truths:
    - "The Preview/Select and wireframe bold band of a bristle-solid stroke is the SAME radius the engine stamps: paintRadiusDocFor with the live Pressure size equals aquarelleFootprintFor with the same pressure fed as sizePressure at the same working height, 12-decimal pinned, for brush and water [HEAD=term-omitted EXPECT=pinned-equal] (D-ptw-01, D-ptw-04)."
    - "The band grows linearly with the recorded sample pressure: on a 1000 px-high sheet, Pressure size 200 adds exactly 100 px of radius at p=1 (diameter +200 px, 10 px base + 200 -> 210 px) and 40 px at p=0.4 (D-ptw-01)."
    - "Pressure size 0, a mouse-recorded stroke (p = the -1 sentinel), pen, eraser and every non-bristle-solid response id render byte-identical polygons to HEAD (D-ptw-04)."
    - "Changing Pressure size re-fits every displayed band on the next render: the cache stamp is revision|width|height|textureId|pressureSize, so no stale polygon is ever served (D-ptw-02)."
    - "Every band display path honors the live tuning: the ScriptStrokeOverlay wireframe branch, resolveAquarelleStrokeBandPx (Preview stroke size) and VectorPathOverlay's recorded-pressure envelope (wireframe and Preview); reads happen only in those narrow leaves — no new signal, no Studio render-body read, no store, engine or persisted change (D-ptw-03)."
    - "Display-only guardrails hold: the focused suites and app typecheck are green; artist Studio UAT is PENDING in the SUMMARY and never claimed passed (D-ptw-05)."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.tsx
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  key_links:
    - from: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      to: packages/efx-watercolor/src/playground/bristles.ts
      via: "paintRadiusDocFor imports solidPressureRadius from '@efxlab/efx-watercolor' (bristles.ts:535, the ONE export Engine.brushRadius adds at Engine.ts:3583-3588 with the Engine.ts:3626 pressure rule p >= 0 ? clamp(p,0,1) : 0) and adds it inside the radius sum BEFORE the water x1.3 factor — never a retyped copy."
    - from: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "narrow leaf read aquarelleSolidTuning.value.pressureSize (signal at aquarelleRecordState.ts:306) beside the strokeSizePreview/wireframeMode reads (ScriptStrokeOverlay.tsx:221-225), passed as buildStrokeBand's third argument in the single call at ScriptStrokeOverlay.tsx:651."
    - from: app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
      to: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      via: "resolveAquarelleStrokeBandPx reads aquarelleSolidTuning.value.pressureSize after the strokeSizePreview gate and passes it as buildStrokeBandCached's fifth argument (aquarelleStrokeSelection.ts:719-724); the stamp at aquarelleStrokeBand.ts:247 becomes revision|width|height|textureId|pressureSize."
    - from: app/src/components/physic-paint/engine/VectorPathOverlay.tsx
      to: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      via: "the recorded-pressure envelope (VectorPathOverlay.tsx:992-999) passes aquarelleSolidTuning.value.pressureSize to buildStrokeBandCached — the THIRD band caller discovered on the tree; its polygon becomes the vector-path-envelope d (VectorPathOverlay.tsx:512-515)."
---

<objective>
The bold Preview/Select contour (aquarelleStrokeBand) must hug the actual painted footprint of Solid Bristle strokes. The engine (Engine.brushRadius, Engine.ts:3566-3589) and the cursor ring (aquarelleFootprint.ts:199-210) add solidPressureRadius(brush.id, solidTuning.pressureSize, sizePr, workingHeight) on top of the base radius; paintRadiusDocFor never applies it, so a bristle-solid band is thinner than the painted width by growth·p/(2H) — 100 px of radius at the default Pressure size 200 and full pressure. The equality test called aquarelleFootprintFor without pressureSize, so the drift was never pinned.

Purpose: the band is a truthful preview of the stamped area — display only. The live SolidTuning pressureSize rides the law as a PARAMETER (the module stays signal-free); the callers read the tuning in their own narrow leaf; the cache stamp learns the tuning so a Pressure size change re-fits every band instead of serving a stale polygon.

Output: the pressureSize-aware band law + cache stamp (Task 1), the tuning threaded through every band caller (Task 2), behavior pins on each caller (Task 3), focused suites + app typecheck green. Studio visuals are user-side live UAT.

Source audit (all items COVERED):
- GOAL (quick description: law parameter, cache stamp, caller threading, equality pins, display-only guardrails, artist UAT) — Tasks 1-3 + verification; decision trace D-ptw-01..05.
- REQ (261210-ptw: one focused quick in milestone v2.2.0) — all tasks; requirements frontmatter.
- RESEARCH (Level 1: no new dependency; solidPressureRadius is already the package export the ring uses — verified in tree; no DISCOVERY.md needed).
- CONTEXT (no CONTEXT.md for a quick; the description's Intention/Diagnosis/Change/Guardrails are the locked decisions D-ptw-01..05 below; live anchors re-verified on the tree 2026-12-10).
- Excluded (never planned): engine/package edits, document/schema/persistence, store pixel APIs, lift ribbon law, the Studio render body, UI/CSS contract tests.

Assumptions (quick-task sane defaults):
- D-ptw-01 (law): paintRadiusDocFor gains pressureSize and docHeight after `pressure` (both default 0) and adds the package's solidPressureRadius(brush.id, pressureSize, clamped, docHeight) to the base radius BEFORE the water x1.3; clamped is already the engine's p >= 0 ? clamp(p,0,1) : 0 operand (-1 sentinel and non-finite land on 0); docHeight 0 is the fail-safe identity. buildStrokeBand gains pressureSize = 0 and passes size.height as docHeight.
- D-ptw-02 (cache): buildStrokeBandCached gains pressureSize = 0; stamp becomes revision|width|height|textureId|pressureSize; the lift branch keeps delegating to buildLiftRibbonCached before the stamp.
- D-ptw-03 (callers): every band caller discovered on the tree — ScriptStrokeOverlay.tsx:651, aquarelleStrokeSelection.ts:719 and VectorPathOverlay.tsx:993 (the third caller the description did not name) — reads aquarelleSolidTuning.value.pressureSize in its own leaf body / resolver and passes it; no new signal, no Studio render-body read (PhysicsPaintStudio.tsx and AquarelleCanvasLayer.tsx untouched), no engine edit.
- D-ptw-04 (pins): aquarelleStrokeBand.test.ts gains the equality pins WITH pressureSize/sizePressure, growth pins, and exact identities at pressureSize 0 / mouse sentinel / pen / eraser / other responses; existing pins stay green unmodified.
- D-ptw-05 (scope + verify): display-only, atomic quick; non-watch vitest via pnpm --filter efx-motion-editor exec vitest run, app typecheck via pnpm --dir app run typecheck; the artist's Studio UAT rows stay PENDING in the SUMMARY.

Decision trace:
- D-ptw-01 law + parameter — Task 1 (a) RED pins, (b) implementation; key_links 1.
- D-ptw-02 cache stamp — Task 1 (b) stamp edit; Task 1 cache pins; Task 3 (c) invalidation pin.
- D-ptw-03 caller threading — Task 2 (a)-(c); key_links 2-4; Task 3 behavior pins.
- D-ptw-04 equality/identity pins — Task 1 (a) pins 1-3; existing suite untouched.
- D-ptw-05 scope/verify chain — both later tasks' constraints + verification section.
</objective>

<execution_context>
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/workflows/execute-plan.md
@/Users/lmarques/Dev/efx-motion-editor/.claude/gsd-core/templates/summary.md
</execution_context>

<context>
@.planning/STATE.md
@CLAUDE.md

# Read once each (patterns to mirror, not to re-derive):
@app/src/components/physic-paint/view/aquarelleStrokeBand.ts
@app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
@app/src/components/physic-paint/engine/aquarelleFootprint.ts
@app/src/components/physic-paint/engine/aquarelleFootprint.test.ts
@app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
@app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
@app/src/components/physic-paint/engine/VectorPathOverlay.tsx
@app/src/components/physic-paint/view/aquarelleRecordState.ts

# Skill discipline:
# - Skill('efx-preact-reactivity'): the tuning is read ONLY in narrow leaves (the overlay render
#   bodies and the bandFor resolver they call) — exactly the strokeSizePreview.value pattern;
#   no new signal/computed, no useState/useEffect, no render-body signal write, no Studio read.
# - No efx-studio-paint / efx-paint-solid-bristle needed: nothing here changes what paint looks
#   like — the band is display-only chrome over recorded samples; the engine law is untouched.

# Live facts verified 2026-12-10 (re-verify if the tree moved):
# - Engine law: brushRadius adds solidPressureRadius(b.id, this.solidTuning.pressureSize,
#   this.stroke?.sizePr ?? 0, workingHeight > 0 ? workingHeight : this.dh) (Engine.ts:3566-3589);
#   sizePr rule at Engine.ts:3626 (q.p >= 0 ? clamp(q.p, 0, 1) : 0); package export at
#   packages/efx-watercolor/src/playground/bristles.ts:535-550 (SOLID_PRESSURE_SIZE 200,
#   SOLID_PRESSURE_SIZE_MAX 500 at lines 452/456).
# - Ring precedent: aquarelleFootprint.ts:199-210 adds the same export; its input carries
#   pressureSize?/sizePressure?/docHeight? (lines 65-77); the app feeds it at
#   AquarelleCanvasLayer.tsx:213 (aquarelleSolidTuning.value.pressureSize) — mirror this wiring.
# - Band module: paintRadiusDocFor 118-137 (water x1.3 at 136); buildStrokeBand 151-180 (station
#   callback 176); buildStrokeBandCached 231-254 (lift branch 240-244, stamp 247); purity pin
#   aquarelleStrokeBand.test.ts:546-559 (no Preact/signals/aquarelleFootprint imports).
# - Band test: equality describe 222-309 (footprint called without pressureSize — the drift);
#   cache describe 449-476; lift delegate 133-154/470-475; helpers point/paintStroke/
#   maxDistanceFromCenterline/horizontalCenterline 56-131. Footprint solid pins to mirror:
#   aquarelleFootprint.test.ts:375-480 (fixture fp(), brushOf('bristle-solid'), H).
# - Callers (complete inventory): ScriptStrokeOverlay.tsx:651 (buildStrokeBand, wireframe branch;
#   narrow reads at 221-225; aquarelleRecordState import line 74; source pin "exactly one import
#   and one call" in VectorPathOverlay.test.ts:1674-1679 counts buildStrokeBand( occurrences == 1);
#   aquarelleStrokeSelection.ts:719-724 in resolveAquarelleStrokeBandPx 701-727 (strokeSizePreview
#   gate 705; bandFor port 746); VectorPathOverlay.tsx:993-998 (recorded-pressure envelope 992-999,
#   aquarelleStrokesRevision import line 55, envelope d from drawn.envelopePx at 512-515).
# - Tuning: aquarelleSolidTuning signal at aquarelleRecordState.ts:306; setter
#   setAquarelleSolidTuning 315-328 (finite-guarded, clamped, compare-then-write); default
#   pressureSize 200 (SOLID_PRESSURE_SIZE); resetAquarelleRecordState does NOT reset it — tests
#   snapshot and restore explicitly.
# - Test harnesses: VectorPathOverlay.test.ts holds the 61-13 wireframe describe (~1524, renders
#   ScriptStrokeOverlay with overlayProps/portOver, band oracle at 1623, ring helper at 3014) and
#   the 62-03 D-09 describe (~2942, pressureStroke/ringOf/envelopeDOf helpers); fixtures use
#   brushId 'wc/round-medium'/'round', so the tuning pass is inert for them.
#   aquarelleStrokeSelection.test.ts: beforeEach 137-147 (setStrokeSizePreview(false)), stroke()
#   helper default brushId 'round' (line 173), resolver pins 1245-1330.
# - Commands: pnpm --filter efx-motion-editor exec vitest run <app-relative paths> (runs in app/);
#   pnpm --dir app run typecheck. NEVER watch mode; NEVER start the dev server (the user runs it).
#   Existing test setup only — no config changes.
</context>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: The band law carries the live Pressure size end-to-end — parameterized law, band builder, cache stamp</name>
  <files>
    app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  </files>
  <behavior>
    - Test 1: paintRadiusDocFor(tool, bristleSolidBrush, engineSize, pressure, 200, SIZE.height) equals aquarelleFootprintFor with pressureSize 200, sizePressure = pressure, docHeight = SIZE.height at 12 decimals, for tool 'brush' and 'water', pressures 0.2/0.5/1.
    - Test 2: on a 1000 px-high sheet, the radius with pressureSize 200 minus the radius with pressureSize 0 is exactly 0.1 doc heights at p=1 and 0.04 at p=0.4; buildStrokeBand grows a straight bristle-solid band by 100 px at p=1.
    - Test 3: exact (toBe) identities: pressureSize 0 (default and explicit) equals the shipped law for several pressures; a recorded mouse sample p=-1 at pressureSize 200 equals pressureSize 0; pen at pressureSize 500 equals pen default; ids 'round'/'bristle-round' at pressureSize 500 equal their defaults; the lift branch with a third argument 500 stays element-for-element the 261029-eur ribbon.
    - Test 4: buildStrokeBandCached returns the same polygon reference for an identical stamp; a pressureSize change (200 -> 0 -> 200) clears and rebuilds (fresh, re-fitted polygon equal to buildStrokeBand at the matching tuning); the lift branch keeps identity with buildLiftRibbonCached.
    - Test 5: every pre-existing pin in aquarelleStrokeBand.test.ts stays green unmodified, purity pin included.
  </behavior>
  <action>
    Write the failing pins FIRST (RED: the law has no pressureSize/docHeight parameters and buildStrokeBand has no third argument, so the new calls do not compile), then implement to GREEN.

    (a) aquarelleStrokeBand.test.ts — add a new describe for 261210-ptw (append after the 261209-style solid pins section; mirror the fixture style of aquarelleFootprint.test.ts:375-480). Build the brush with buildBrushForStroke('bristle-solid', { textureId: null, overrides: NEUTRAL_TOOL_OVERRIDES }) and reuse the existing engineSizeOf()/SIZE/helpers. Pins 1-4 of the behavior block, plus: buildStrokeBand(stroke, SIZE, 500) for a 'round' stroke equals buildStrokeBand(stroke, SIZE) (exact), and buildStrokeBand lift with pressureSize 500 equals buildLiftRibbon element-for-element.

    (b) aquarelleStrokeBand.ts — extend the '@efxlab/efx-watercolor' import (lines 47-52) with solidPressureRadius. Then:
    - paintRadiusDocFor gains pressureSize = 0 and docHeight = 0 after pressure. In the non-pen branch, after the existing base radius, add solidPressureRadius(brush.id, pressureSize, clamped, docHeight) to that base and apply the water x1.3 to the whole sum (growth BEFORE the factor, exactly like Engine.brushRadius). Keep the existing clamped operand and note in the comment that it already implements the engine's p >= 0 ? clamp(p,0,1) : 0 (Engine.ts:3626) — the sentinel -1 and non-finite values land on 0. Update the docblock to name the dynamic-size term (Engine.ts:3566-3589 / aquarelleFootprint.ts:199-210) as the pinned-equal law.
    - buildStrokeBand gains pressureSize = 0 as its third parameter; the station callback becomes paintRadiusDocFor(tool, tip.brush, engineSize, point.p, pressureSize, size.height) * size.height.
    - buildStrokeBandCached gains pressureSize = 0 as its fifth parameter; the stamp becomes `${revision}|${size.width}|${size.height}|${stroke.textureId ?? ''}|${pressureSize}`; forward pressureSize to buildStrokeBand. The lift branch stays byte-identical (delegates before the stamp).
    - The module stays signal-free: no Preact/signals import, no tuning read here (purity pin unchanged); docHeight 0 keeps the shipped identity fail-safe (solidPressureRadius returns 0).
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    All existing pins in aquarelleStrokeBand.test.ts stay green unmodified; the new pins pass: bristle-solid equality with the ring at 12 decimals for brush and water, +100 px radius at p=1 / +40 px at p=0.4 on a 1000-high sheet, exact identities at pressureSize 0 / mouse sentinel / pen / other responses, and a cache that re-fits on a pressureSize change.
  </done>
</task>

<task type="auto">
  <name>Task 2: Thread the live tuning through every band caller — narrow leaf reads only</name>
  <files>
    app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx
    app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    app/src/components/physic-paint/engine/VectorPathOverlay.tsx
  </files>
  <action>
    (a) ScriptStrokeOverlay.tsx — add aquarelleSolidTuning to the existing '../view/aquarelleRecordState' import (line 74). Read const solidPressureSize = aquarelleSolidTuning.value.pressureSize; beside the other narrow reads (after the wireframeMode read, before the early return at 226-228). Pass it as the third argument of the single buildStrokeBand call at line 651. The source pin "exactly one import and one call" (VectorPathOverlay.test.ts:1674-1679) must still pass: one import, one call, extra argument only.

    (b) aquarelleStrokeSelection.ts — add aquarelleSolidTuning to the aquarelleRecordState import block (lines 77-107). In resolveAquarelleStrokeBandPx, after the strokeSizePreview.value gate (line 705) and before the buildStrokeBandCached call (line 719), read aquarelleSolidTuning.value.pressureSize and pass it as the fifth argument. Extend the existing comment that names strokeSizePreview as the narrow-leaf subscription to name the tuning too: the caller is the overlay's render (bandFor), so the subscription is the leaf's, never the Studio body's.

    (c) VectorPathOverlay.tsx — add aquarelleSolidTuning to the '../view/aquarelleRecordState' import (line 55). Read aquarelleSolidTuning.value.pressureSize once in the leaf body (beside the playFrame/showStructure reads, ~962-968) and pass it as the fifth argument of the single buildStrokeBandCached call (lines 993-998). This covers a bristle-solid stroke's recorded-pressure envelope under wireframe and Preview — the third band caller discovered on the tree.

    Constraints: no new signal/computed; no store write; no render-body signal write; no Studio render-body read (PhysicsPaintStudio.tsx and AquarelleCanvasLayer.tsx stay untouched); no engine or package edit; lift paths untouched; useState/useEffect forbidden.
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    All three callers pass aquarelleSolidTuning.value.pressureSize into the band builder (ScriptStrokeOverlay wireframe branch, resolveAquarelleStrokeBandPx, VectorPathOverlay recorded-pressure envelope); the tuning read exists only in those leaves; every listed suite and app typecheck are green (their fixtures are non-bristle-solid, so the pass is inert for them).
  </done>
</task>

<task type="auto">
  <name>Task 3: Behavior pins — each caller re-fits its band from the live Pressure size</name>
  <files>
    app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
    app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  </files>
  <action>
    Pins only — no production code in this task. Tests-only edits; set and restore the tuning inside each file (per-file module isolation does not reset module signals within a run; resetAquarelleRecordState leaves the tuning alone). Snapshot aquarelleSolidTuning.value in beforeEach and restore via aquarelleSolidTuning.value = snapshot in afterEach.

    (a) VectorPathOverlay.test.ts, 61-13 wireframe describe (~1524): add "the wireframe band honors the live Pressure size". Record a hand-painted bristle-solid stroke with vectorStroke({ mutationId: <fresh id>, anchors: undefined, brushId: 'bristle-solid', toolOverrides: NEUTRAL_TOOL_OVERRIDES }) (its points already carry p=1); set setAquarelleSolidTuning({ pressureSize: 200 }); wireframeMode.value = true; render ScriptStrokeOverlay(overlayProps(portOver(rows))). Assert the stroke-size-band d equals the ring built from buildStrokeBand(stroke, SIZE, 200).polygonPx and DIFFERS from the ring at buildStrokeBand(stroke, SIZE) (non-vacuous); then set pressureSize 0, re-render, and the d equals the default ring.

    (b) Same file, 62-03 D-09 describe (~2942): add a pin for the recorded-pressure envelope. Use pressureStroke(<fresh id>, { anchors: [...], brushId: 'bristle-solid' }) with the tuning at 200; wireframe on; envelopeDOf must equal ringOf(buildStrokeBand(stroke, SIZE, 200).polygonPx) and differ from the tuning-0 ring; after setAquarelleSolidTuning({ pressureSize: 0 }) the envelope equals the default ring. (The overlay feeds drawn.envelopePx straight into the envelope d — VectorPathOverlay.tsx:512-515.)

    (c) aquarelleStrokeSelection.test.ts, in the shipped resolveAquarelleStrokeBandPx describe (~1245-1330): add a pin with setStrokeSizePreview(true) and a recorded bristle-solid stroke (stroke() helper with brushId 'bristle-solid', point p=1). The resolver's polygon equals buildStrokeBand(stroke, SHEET, 200).polygonPx; after setAquarelleSolidTuning({ pressureSize: 0 }) it equals buildStrokeBand(stroke, SHEET).polygonPx — proving the narrow-leaf read plus the cache-stamp invalidation. Add the buildStrokeBand and tuning imports needed.

    Constraints: no watch mode; no new fixtures beyond the existing helpers; every new pin must be non-vacuous (the two tunings must produce different polygons for the bristle-solid stroke).
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/view/aquarelleStrokeBand.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    Three caller-level pins pass and are non-vacuous: the wireframe band and the vector recorded-pressure envelope re-fit when Pressure size changes, and the Select Preview resolver re-fits through the cache stamp; the tuning is restored between tests; the listed suites and app typecheck are green.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded stroke + session tuning → band geometry | In-process display inputs; recorded samples may carry sentinels (-1) and malformed numerics, the tuning a 0..500 session value. The band polygon is display chrome only (never persisted, never exported, never a hit-test input). |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|----------|-----------|----------|-------------|-----------------|
| T-261210-ptw-01 | Tampering (display integrity) | buildStrokeBandCached stamp (aquarelleStrokeBand.ts:247) | medium | mitigate | pressureSize joins the stamp (revision\|width\|height\|textureId\|pressureSize) so a Pressure size change clears the map and rebuilds; pinned by Task 1 cache pins and Task 3 (c) invalidation pin. |
| T-261210-ptw-02 | Denial of Service (render storm / OOM) | aquarelleSolidTuning subscription | medium | mitigate | the tuning is read only in the narrow leaves (ScriptStrokeOverlay render, resolveAquarelleStrokeBandPx called from that render, VectorPathOverlay render) — never the Studio render body; no new signal; no render-body write (efx-preact-reactivity). |
| T-261210-ptw-03 | Denial of Service (NaN geometry) | paintRadiusDocFor growth term | low | mitigate | solidPressureRadius finite-guards and clamps amount to 0..500, clamps pressure to 0..1, and returns 0 for non-finite/non-positive docHeight; the default parameters (0, 0) keep the shipped identity; existing NaN-safety pins stay green. |
| T-261210-ptw-SC | Tampering (supply chain) | package installs | low | accept | no package-manager installs and no new dependency in this plan (the law is an existing package export); no legitimacy gate needed. |
</threat_model>

<verification>
All commands run from the repo root; paths are app-relative inside the efx-motion-editor filter. Never watch mode; never start the dev server.

- Band law + equality pins: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts`
- Affected overlay/selection suites: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts`
- Ring law untouched: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/engine/aquarelleFootprint.test.ts`
- App typecheck: `pnpm --dir app run typecheck`
- Scope check: `git status --short` shows exactly the seven files in files_modified — no engine, package, store, Studio or document file changed.
- Artist Studio UAT (PENDING in the SUMMARY, never claimed passed): a bristle-solid stroke with Pressure size > 0 has the bold band (Preview on / wireframe) hug the painted width at every pressure; changing Pressure size re-fits the band; a mouse-drawn stroke stays exactly the base width; every other response is unchanged; the vector spine stays exact.
</verification>

<success_criteria>
- paintRadiusDocFor equals aquarelleFootprintFor at 12 decimals for bristle-solid across pressures (brush and water) when the tuning is passed; the growth is linear (100 px radius at p=1 for Pressure size 200 on a 1000-high sheet).
- Pressure size 0, mouse sentinel p=-1, pen, eraser and non-bristle-solid responses are byte-identical to HEAD.
- buildStrokeBandCached's stamp carries pressureSize and re-fits on change; the lift branch is untouched.
- All three band callers read aquarelleSolidTuning.value.pressureSize in their own narrow leaf; no new signal; no Studio render-body read; no engine, store or persisted change.
- Focused suites (band, footprint, selection, VectorPathOverlay, ScriptStrokeOverlay trio) and pnpm --dir app run typecheck are green.
- The SUMMARY records the artist's Studio UAT as PENDING with the five rows above; never claimed passed.
</success_criteria>

<output>
Create `.planning/quick/261210-ptw-fidelity-of-the-stroke-border-milestone-/261210-ptw-01-SUMMARY.md` when done
</output>
