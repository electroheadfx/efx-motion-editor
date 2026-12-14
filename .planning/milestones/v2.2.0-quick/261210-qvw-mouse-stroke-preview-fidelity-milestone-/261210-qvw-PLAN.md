---
phase: 261210-qvw
plan: 01
type: tdd
wave: 1
depends_on: []
files_modified:
  - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
  - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
  - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
autonomous: true
requirements: [261210-qvw]
estimate:
  tokens: 28000
  raw_tokens: 42000
  tasks: 2
  confidence: high

must_haves:
  truths:
    - "A recorded mouse stroke (every sample p = the -1 sentinel) carrying pointTicks draws its band at the engine's simulated-pressure width: half-width equals paintRadiusDocFor(tool, brush, engineSize, sim, 0, height) x clamp(1 - speed*speedThin, 0.4, 1) x height, with speed -> v and sim -> clamp(1.05 - 0.1v, 0.9, 1); on the canonical 12 px round fixture at v = 1 the half-width is 29.2 px against the shipped 6.7 px sentinel minimum [HEAD=6.7-px-sentinel-min EXPECT=29.2-px-sim-law] (D-qvw-01, D-qvw-03)."
    - "The first dab of a replayed stroke is the engine's initial 0.45 simulated pressure with speed 0 (D-qvw-01)."
    - "Pen strokes, any sample with real (finite, >= 0) pressure, vector/anchor strokes, lift and sentinel strokes without a usable time base render byte-identical polygons to HEAD (D-qvw-03, D-qvw-04)."
    - "Malformed time bases (missing or ill-sized pointTicks, non-monotonic or non-finite ticks, non-finite coordinates or aspect) never throw and never emit NaN: the replay returns null and the band keeps the shipped sentinel width (D-qvw-02)."
    - "The band cache never serves a stale width: pointTicks changes ride the existing revision-keyed stamp revision|width|height|textureId|pressureSize (no stamp change) and the cached polygon equals the uncached builder across a revision change (D-qvw-05)."
    - "Display-only guardrails hold: the four listed files are the only changes (no engine/package edit, no persisted field, no store pixel API, no new signal); the affected suites and app typecheck are green; artist Studio UAT is PENDING in the SUMMARY and never claimed passed (D-qvw-06)."
  artifacts:
    - app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    - app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    - app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
  key_links:
    - from: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      to: packages/efx-watercolor/src/playground/Engine.ts
      via: "replayMousePressure mirrors the processInput recurrence verbatim (Engine.ts:3644-3659: sdt = max(q.t - s.t, 1)/1000; k = 0.5 mouse at 3647; speed += (len/sdt - speed)*(1 - exp(-sdt*0.6)) at 3650 with SPEED_SMOOTHING = 0.6 at 523; target = clamp(1.05 - speed*0.1, 0.9, 1) at 3658 with SIM_PRESSURE_SLOPE = 0.1 / SIM_PRESSURE_FLOOR = 0.9 at 510-511; simPressure += (target - simPressure)*(1 - exp(-sdt*6)) at 3659; initial simPressure 0.45 at 2342; pressureOf p >= 0 ? p : simPressure at 3603) — constants named in comments, never retyped silently."
    - from: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      to: app/src/components/physic-paint/view/aquarelleLiftRibbon.ts
      via: "the station callback receives the ORIGINAL point objects decimateStations keeps (aquarelleLiftRibbon.ts:75-86 pushes points[Math.round(...)] references), so a Map keyed by the recorded point identity maps each replay step onto its kept station — no index plumbing into the shared geometry core."
    - from: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      to: app/src/components/physic-paint/engine/ScriptStrokeOverlay.tsx, app/src/components/physic-paint/view/aquarelleStrokeSelection.ts, app/src/components/physic-paint/engine/VectorPathOverlay.tsx
      via: "all three band callers already pass the FULL AquarelleStroke record (ScriptStrokeOverlay.tsx:658, aquarelleStrokeSelection.ts:728, VectorPathOverlay.tsx:1002), so widening the buildStrokeBand/buildStrokeBandCached Picks with 'pointTicks' needs no call-site edit; VectorPathOverlay's recorded-pressure envelope stays gated on hasRecordedPressureProfile (VectorPathOverlay.tsx:1001)."
    - from: app/src/components/physic-paint/view/aquarelleStrokeBand.ts
      to: app/src/components/physic-paint/view/aquarelleRecordState.ts
      via: "every record mutation bumps aquarelleStrokesRevision (aquarelleRecordState.ts:1589-1593) and the restore path sets pointTicks from pts[].tick (2940), so the revision-keyed cache stamp already covers pointTicks — no stamp change, pinned in Task 1."
---

<objective>
A mouse-painted stroke's bold Preview/Select and wireframe band must hug the width the watercolor engine actually paints. The engine evolves a per-stroke SIMULATED pressure for samples with no pen pressure (the -1 sentinel): positions smooth by k (0.5 mouse / 0.65 pen, Engine.ts:3647), speed smooths over sdt (3650), target = clamp(1.05 - speed*0.1, 0.9, 1) (3658), simPressure chases it at rate 6 (3659) from an initial 0.45 (2342), and pressureOf substitutes it for the sentinel (3603); brushRadius then multiplies clamp(1 - speed*speedThin, 0.4, 1) (3579). paintRadiusDocFor maps the sentinel to 0, so a bristle-round mouse stroke's band draws the brush MINIMUM while the engine paints 0.9-1.0 — verified at HEAD: band 10 px vs paint 35 px median (~4x).

Purpose: the band is a truthful, display-only preview of the stamped area for pressure-less pointers. The law is replayed LOCALLY from the recorded samples + their real 60 Hz pointTicks inside the pure band module — no engine edit, no signal, no persisted field.

Output: a pure replayMousePressure export mirroring the engine recurrence + the band composition `paintRadiusDocFor(..., sim, 0, height) x speedThin x height` for sentinel samples (Task 1, RED pins first then GREEN), caller-surface pass-through pins on the Select resolver and the vector overlay gate (Task 2), focused suites + app typecheck green. Studio visuals are user-side live UAT (PENDING in the SUMMARY).

Source audit (all items COVERED):
- GOAL (quick description: engine sim-pressure replay from pointTicks in aquarelleStrokeBand; speed-thin factor; first dab 0.45; pen/real-pressure byte-identity; fail-safe for unusable time bases; vector/lift untouched; pins (a)-(d); display-only guardrails; artist UAT PENDING) — Tasks 1-2 + verification; decision trace D-qvw-01..06.
- REQ (261210-qvw: one focused quick in milestone v2.2.0) — both tasks; requirements frontmatter.
- RESEARCH (Level 1: no new dependency; the recurrence and its constants are read from the vendored engine in-tree; pointTicks is already the recorded contract — no DISCOVERY.md needed).
- CONTEXT (no CONTEXT.md for a quick; the description's Intention/Diagnosis/Change/Guardrails are the locked decisions D-qvw-01..06 below; live anchors re-verified on the tree 2026-12-10).
- Excluded (never planned): engine/package edits (Engine.ts read-only), the pen splat speed term (Engine.ts:3558) and the water speed-growth term (Engine.ts:3560), the bake's scripted k=0.65 head transient (Engine.ts:2341, steady-state identical), vector anchor-envelope behavior, lift, document/schema/persistence, store pixel APIs, new signals, UI/CSS contract tests.

API checkpoint: No external API integration: the fix replays a recorded in-memory law inside one pure view module; no network, no endpoint, no persisted format field.

TDD shape: RED pins first (Task 1 behavior block; the helper resolves through a dynamic import so the RED run fails behaviourally with a named error, mirroring aquarelleStrokeBand.test.ts:483-502), then GREEN; commits test(261210-qvw-01) then feat(261210-qvw-01).

Assumptions (quick-task sane defaults):
- D-qvw-01 (law): aquarelleStrokeBand exports the pure replayMousePressure(points, pointTicks, aspect) returning one { simPressure, speed } step per recorded sample or null; it mirrors Engine.ts:3644-3659 exactly (same constants, same update ORDER: speed update, then target from the NEW speed, then sim update; first sample = { 0.45, 0 }) and smooths positions from the first recorded point.
- D-qvw-02 (time base): sdt = max(tick[i] - tick[i-1], 1) / 60 seconds — tick deltas are real 60 Hz host ticks (HOST_TICK_MS = 1000/60, AquarelleCanvasLayer.tsx:86-87), the max(...,1) mirrors the engine's min guard, and the bake feeds one engine tick per sample (engineAdapter.ts:512-560), so the replay matches the COMMITTED deposit; event-time quantization to 60 Hz is the declared approximation. A zero tick delta is legitimate (several samples per tick, recorded contract) and yields sdt = 1/60, never zero. Only deltas are consumed. Validation is total: missing/ill-sized pointTicks, any non-finite/negative/non-monotonic tick, any non-finite coordinate or non-finite/non-positive aspect -> null (whole-stroke fail-safe; no partial replay).
- D-qvw-03 (composition + identities): the replay feeds ONLY samples whose p is not real (real = Number.isFinite(p) && p >= 0 — the hasRecordedPressureProfile discriminator; the engine reads p >= 0 ? p : simPressure, so non-finite p follows the sentinel branch). Sentinel radius = paintRadiusDocFor(tool, brush, engineSize, sim, 0, height) x clamp(1 - speed*speedThin, 0.4, 1) x height: pressureSize = 0 because the engine's Solid Bristle addition reads sizePr = 0 for a pressure-less pointer (Engine.ts:3626, 3582-3587), and the clamp operand reproduces Engine.brushRadius's speed-thin factor (3579). Real-pressure samples keep the shipped point.p call byte-identically; pen splat speed and the water speed-growth term stay out of scope (declared approximations in the law's comment).
- D-qvw-04 (surfaces + k): the band mirrors the LIVE mouse pointer path (k = 0.5, Engine.ts:3647); the bake's scripted replay hardcodes pointerType 'pen' (k = 0.65, Engine.ts:2341) — a head-transient difference only (the speed fixed point len -> step distance is k-independent), documented, not mirrored. The three band callers already pass full records, so only the buildStrokeBand/buildStrokeBandCached Picks gain 'pointTicks'. VectorPathOverlay's recorded-pressure envelope stays gated on hasRecordedPressureProfile: an all-sentinel stroke keeps the anchor-width envelope (Change 4); its D-09 comment is updated because "reproducing the speed law would import the engine" is no longer the reason — the construction view is anchor-authoritative (behaviour identical, pinned in Task 2).
- D-qvw-05 (cache): no stamp change. The stamp revision|width|height|textureId|pressureSize (aquarelleStrokeBand.ts:290) is invalidated by the aquarelleStrokesRevision bump every record mutation performs (aquarelleRecordState.ts:1593) and the restore path carries pointTicks (2940) — pinned by a revision-change cache pin instead of a stamp edit.
- D-qvw-06 (scope + verify): display-only, atomic quick; non-watch vitest via pnpm --filter efx-motion-editor exec vitest run, app typecheck via pnpm --dir app run typecheck; the artist's Studio UAT rows stay PENDING in the SUMMARY.

Decision trace:
- D-qvw-01 replay law — Task 1 (a) RED helper pins, (b) implementation; key_links 1.
- D-qvw-02 time base + fail-safe — Task 1 (a) null pins, Task 1 (b) validation; key_links 1.
- D-qvw-03 composition + identities — Task 1 (a) band pins (a)-(d), (b) radiusOf branch; key_links 3.
- D-qvw-04 surfaces + k — Task 1 (b) Picks/docblocks; Task 2 (b) overlay gate pin; key_links 2-3.
- D-qvw-05 cache — Task 1 (a) cache pin; no code change.
- D-qvw-06 scope/verify chain — both tasks' constraints + verification section.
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
@app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
@app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
@app/src/components/physic-paint/view/aquarelleLiftRibbon.ts
@packages/efx-watercolor/src/playground/Engine.ts
@packages/efx-watercolor/src/payload/toStudioStroke.ts
@app/src/components/physic-paint/view/aquarelleRecordState.ts

# Skill discipline:
# - The band module stays PURE: no Preact/signals/DOM/stateful-footprint import; the purity pin
#   (aquarelleStrokeBand.test.ts:705-718) stays green unmodified. No new signal/computed, no
#   useState/useEffect, no Studio render-body read, no store write.
# - No efx-studio-paint / efx-paint skills needed: nothing here changes what paint looks like —
#   the band is display-only chrome over recorded samples; the engine law is untouched.

# Live facts verified 2026-12-10 (re-verify if the tree moved):
# - Engine recurrence: processInput 3605; sdt 3644; k 3647 (mouse 0.5 / pen 0.65); speed 3650;
#   target 3658; sim update 3659; constants SPEED_SMOOTHING = 0.6 (523), SIM_PRESSURE_SLOPE = 0.1
#   (510), SIM_PRESSURE_FLOOR = 0.9 (511); initial simPressure 0.45 (2342, native path 3354);
#   pressureOf 3603; brushRadius 3566-3588 (speed-thin 3579, solid addition 3582-3587); radius()
#   water x1.3 x (1 + min(speed,2.5)*0.12) at 3560, pen at 3558; aspect = dw/dh at 3616; scriptBegin
#   hardcodes pointerType 'pen' at 2341; native pointerDown carries e.pointerType at 3353.
# - Record contract: AquarelleStroke.pointTicks?: readonly number[] (toStudioStroke.ts:194-201 —
#   "may repeat, may skip; replay must keep them"); projection tick law 245-266 (trunc, monotonic
#   clamp, ticks = max(1, lastTick)); recorder pushes Math.round((sample.t - start)/HOST_TICK_MS),
#   HOST_TICK_MS 1000/60 at AquarelleCanvasLayer.tsx:86-87, 306-326; live record carries
#   pointTicks at 811; restore sets pointTicks from pts[].tick at aquarelleRecordState.ts:2940.
# - Bake replay: engineAdapter.ts feedDueSample 512-560 — one advanceClock(1000*HOST_DT) +
#   engine.tick(HOST_DT) per fed sample, raw p sentinel preserved (529), scripted pointerType 'pen'.
# - Band module: paintRadiusDocFor 133-163 (water x1.3 at 162); buildStrokeBand 182-219 (station
#   callback 208-215); hasRecordedPressureProfile 243-253 (D-09 comment 221-242 says the speed law
#   is forbidden to reproduce — superseded by this quick, reason updates to "construction view is
#   anchor-authoritative"); buildStrokeBandCached 271-297 (stamp 290); purity pin
#   aquarelleStrokeBand.test.ts:705-718; dynamic-resolve RED precedent 483-502.
# - Geometry core: decimateStations keeps ORIGINAL point refs (aquarelleLiftRibbon.ts:75-86);
#   buildSupportBandStations 115-151 calls radiusOf(point) on kept refs and drops non-finite
#   stations (143, T-261029-eur-01).
# - Cache law: every record mutation bumps aquarelleStrokesRevision (aquarelleRecordState.ts:1589-1593).
# - Callers pass full records: ScriptStrokeOverlay.tsx:658 (wireframe buildStrokeBand),
#   aquarelleStrokeSelection.ts:728 (resolveAquarelleStrokeBandPx 705-737, revision read 731),
#   VectorPathOverlay.tsx:1002 (recorded-pressure envelope 1001-1008, gate on
#   hasRecordedPressureProfile at 1001).
# - Tests: band helpers point/paintStroke/maxDistanceFromCenterline/horizontalCenterline 56-131,
#   Recorded Pick 60-63, CANONICAL size 12 -> engine size 0.375 (engineSizeOf 93-95); 261210-ptw
#   identity pins 553-703 (all -1, NO pointTicks -> identical rings at Pressure size 0/200 — must
#   stay green UNMODIFIED). Selection test: stroke() helper 154-190 lacks a pointTicks option;
#   point() returns p 1; resolveAquarelleStrokeBandPx describe 1189+ with recordAquarelleStroke/
#   entryOf; distanceToPolyline hoisted 195. VectorPathOverlay.test.ts: 62-03 describe 2985+
#   with pressureStroke/mouseStroke/ringOf/bandRingOf/anchorRingOf/envelopeDOf helpers; fixtures
#   accept pointTicks via Partial<AquarelleStroke> overrides.
# - Brush presets: round [0.011, 0.05] pressureSize 1 speedThin 0 (brushes.ts:396); rigger
#   [0.0015, 0.0065] pressureSize 0.7 speedThin 0.08 (brushes.ts:489-493); Brush.speedThin is a
#   required number (70).
# - Commands: pnpm --filter efx-motion-editor exec vitest run <app-relative paths>; pnpm --dir app
#   run typecheck. NEVER watch mode; NEVER start the dev server (the user runs it). Existing test
#   setup only — no config changes.
</context>

<feature>
  <name>The mouse simulated-pressure replay law</name>
  <files>app/src/components/physic-paint/view/aquarelleStrokeBand.ts, app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts</files>
  <behavior>
    - replayMousePressure(points, pointTicks, aspect) returns one { simPressure, speed } per recorded sample, or null — never throws.
    - First sample: simPressure 0.45, speed 0 (the engine's initial values, Engine.ts:2342/3647).
    - Per sample i: sdt = max(tick[i] - tick[i-1], 1)/60; k = 0.5; nx = cx + (x - cx)*k, ny = cy + (y - cy)*k; len = hypot((nx - cx)*aspect, ny - cy); speed += (len/sdt - speed)*(1 - exp(-sdt*0.6)); target = clamp(1.05 - speed*0.1, 0.9, 1); simPressure += (target - simPressure)*(1 - exp(-sdt*6)).
    - Cases: straight line at 1/60 doc heights per tick, 1200 samples, ticks 0..1199 -> final speed ~1, simPressure ~0.95; the same at 1/600 per tick -> final speed ~0.1, simPressure ~1 (upper clamp); no ticks / ill-sized list / non-monotonic ticks / NaN tick / NaN coordinate / non-finite or non-positive aspect -> null.
    - Band: a sentinel stroke with usable ticks composes paintRadiusDocFor(tool, brush, engineSize, sim, 0, height) x clamp(1 - speed*speedThin, 0.4, 1) x height per kept station; without usable ticks the shipped sentinel law (clamped 0) is byte-identical.
  </behavior>
  <implementation>
    Append replayMousePressure (plus its readonly step interface) after hasRecordedPressureProfile in aquarelleStrokeBand.ts; extend both builder Picks with 'pointTicks'; in buildStrokeBand compute needsReplay = any sample not real (Number.isFinite(p) && p >= 0), run the replay once, and key a Map<recorded point, step> by identity (decimateStations keeps the original references); the radiusOf closure uses the step branch only for non-real samples and the speed-thin clamp only there. Header/docblock comments name the mirrored engine lines, the 60 Hz quantization, the bake k=0.65 head-transient difference, and the excluded terms (pen splat speed, water speed growth).
  </implementation>
</feature>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Replay the engine mouse-pressure law end-to-end — pure helper, band composition, fail-safe, cache pin</name>
  <files>
    app/src/components/physic-paint/view/aquarelleStrokeBand.ts
    app/src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  </files>
  <behavior>
    RED pins first (append a 261210-qvw describe after the 261210-ptw block; resolve the not-yet-exported helper through a dynamic import exactly like aquarelleStrokeBand.test.ts:483-502, so RED fails with a named error, never at module load):
    - Test 1 (helper law, pin a): a straight constant-speed mouse line at 1/60 doc heights per tick, 1200 samples, pointTicks 0..1199, aspect 1 -> final step speed toBeCloseTo(1, 4) and simPressure toBeCloseTo(0.95, 6) (analytic: v = 1 doc height/s, target = clamp(1.05 - 0.1, 0.9, 1) = 0.95); the same at 1/600 per tick -> speed toBeCloseTo(0.1, 4), simPressure toBeCloseTo(1, 6) (upper clamp).
    - Test 2 (pin b): the first returned step of a two-sample stroke is exactly { simPressure: 0.45, speed: 0 } (toBe).
    - Test 3 (fail-safe, pin d): null for missing pointTicks, length mismatch, non-monotonic [0, 2, 1], NaN tick, NaN x, aspect NaN/0; buildStrokeBand of a sentinel stroke with ill-sized or non-monotonic ticks has the SAME ring as the same stroke with no pointTicks (exact string equality through the existing ring helper), so the shipped sentinel width survives.
    - Test 4 (band composition, pin c): paintStroke('brush', straight y=0.5 sentinel line with ticks, ROUND, 'round') on SIZE 1000x1000 -> maxDistanceFromCenterline toBeCloseTo(paintRadiusDocFor('brush', roundBrush(), 0.375, 0.95, 0, 1000) * 1000, 6); the same stroke without ticks is the exact shipped minimum paintRadiusDocFor('brush', roundBrush(), 0.375, 0) * 1000, and the ticks band is greater than 4x it (the ~4x defect this quick closes).
    - Test 5 (speed-thin): the same fixture with brushId 'rigger' (speedThin 0.08) -> maxDistanceFromCenterline toBeCloseTo(paintRadiusDocFor('brush', riggerBrush(), 0.375, 0.95, 0, 1000) * 0.92 * 1000, 6) (clamp(1 - 1*0.08, 0.4, 1) = 0.92).
    - Test 6 (byte-identity, pin d): a pen stroke with pointTicks rings EXACTLY like the same stroke without pointTicks; a stroke whose samples are all real pressure (p 0.4/0.6) with pointTicks rings exactly like the same stroke without; the lift branch is untouched.
    - Test 7 (cache): buildStrokeBandCached of a ticks mouse stroke toEqual buildStrokeBand of the same stroke; a second stroke object with the same mutationId but different pointTicks at a HIGHER revision returns the freshly rebuilt polygon (toEqual its buildStrokeBand, different from the first) — the revision stamp covers tick changes without a stamp edit.
    - Test 8: every pre-existing pin stays green UNMODIFIED — notably the 261210-ptw mouse identity pin (all -1, no pointTicks, Pressure size 0 vs 200) and the purity pin.
  </behavior>
  <action>
    (a) RED — write the failing pins in aquarelleStrokeBand.test.ts first. Widen the local Recorded Pick (lines 60-63) with 'pointTicks'; fixtures pass pointTicks as an extra property variable, so at HEAD the extra key is ignored at runtime and the band pins fail BEHAVIOURALLY (min width instead of the sim law), while the helper pins fail with the named dynamic-import error. Commit: test(261210-qvw-01): add failing pins for the engine mouse-pressure replay band.
    (b) GREEN — implement in aquarelleStrokeBand.ts:
    - Export interface MousePressureStep { readonly simPressure: number; readonly speed: number } and export function replayMousePressure(points: readonly AquarellePoint[], pointTicks: readonly number[] | undefined, aspect: number): MousePressureStep[] | null. Validate FIRST (total, whole-stroke): array with length === points.length; every tick finite and >= 0 and non-decreasing; every x/y finite; aspect finite and > 0; any failure returns null. Then replay exactly the D-qvw-01/02 recurrence in order: start { simPressure 0.45, speed 0 } at the first point; per next sample sdt = Math.max(tick[i] - tick[i-1], 1) / 60, k 0.5, the two smoothed exp updates with constants 0.6 / 0.1 / 0.9 / 6. Do not use clamp copies from the package — a local Math.min/Math.max is enough.
    - buildStrokeBand and buildStrokeBandCached Picks gain 'pointTicks'. In buildStrokeBand (after the lift branch): needsReplay = stroke.points.some((p) => !(Number.isFinite(p.p) && p.p >= 0)); replay = needsReplay ? replayMousePressure(stroke.points, stroke.pointTicks, size.width / size.height) : null; when replay is non-null build a Map from each recorded point REFERENCE to its step. The radiusOf closure: when the point has a replay step AND its p is not real, return paintRadiusDocFor(tool, tip.brush, engineSize, step.simPressure, 0, size.height) * speedThinFactor(tip.brush, step.speed) * size.height; otherwise the shipped call unchanged (point.p, the caller's pressureSize). Private helper speedThinFactor(brush, speed) = Math.min(1, Math.max(0.4, 1 - speed * brush.speedThin)).
    - Comments: docblock the helper with the mirrored Engine.ts lines and constants, the update order, the sdt law (60 Hz quantization declared; zero tick delta -> 1/60; only deltas consumed), the live k 0.5 vs the bake's scripted k 0.65 head transient, and the excluded pen splat / water speed-growth terms. Update the hasRecordedPressureProfile D-09 comment: the reason an all-sentinel stroke keeps the anchor envelope in the CONSTRUCTION view is that the view is anchor-authoritative — the band now reproduces the speed law locally (behaviour unchanged). Extend the module header with the 261210-qvw paragraph. The module stays signal-free and pure.
    - No stamp change (D-qvw-05). Commit: feat(261210-qvw-01): replay the engine mouse-pressure law in the stroke band.
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    All existing pins in aquarelleStrokeBand.test.ts stay green unmodified; the new pins pass: the replay matches the analytic fixed point (speed 1 / sim 0.95 at v=1; 0.1 / 1 at v=0.1), first step 0.45/0, the band half-width on the canonical round fixture is 29.2 px (vs 6.7 px shipped minimum, > 4x), the rigger speed-thin factor is 0.92, pen/real-pressure/lift/untimed strokes are byte-identical, malformed time bases fall back without NaN, and the cache serves the fresh polygon across a revision change.
  </done>
</task>

<task type="auto">
  <name>Task 2: Caller-surface pins — Select resolver pass-through and the vector overlay gate, then affected suites + typecheck</name>
  <files>
    app/src/components/physic-paint/view/aquarelleStrokeSelection.test.ts
    app/src/components/physic-paint/engine/VectorPathOverlay.test.ts
  </files>
  <action>
    Pins only — no production code in this task (the callers already pass full records; D-qvw-04).
    (a) aquarelleStrokeSelection.test.ts — add pointTicks?: readonly number[] to the stroke() helper options (lines 154-190) and spread it conditionally like the other optional keys. In the 261101-mvg preview stroke size band describe, add: a mouse stroke (inline points with p -1 at y 0.3, three+ samples) recorded at a fresh mutationId with pointTicks and a twin stroke with the SAME points and no pointTicks; setStrokeSizePreview(true); resolveAquarelleStrokeBandPx(entryOf(twinId), SHEET) is defined and its polygonPx EQUALS buildStrokeBand(ticksStroke, SHEET).polygonPx (import buildStrokeBand from './aquarelleStrokeBand') — the resolver picks the replay up unchanged; and the ticks band's max distance from the horizontal centerline (distanceToPolyline, hoisted at 195) is at least 2x the no-ticks band's (non-vacuous; exact law values live in Task 1's pins).
    (b) VectorPathOverlay.test.ts, in the 62-03 describe: add a pin "keeps the anchor envelope for an all-sentinel mouse profile EVEN with recorded ticks": mouseStroke(freshId, { pointTicks: [0, 1, 2] }) with wireframeMode on -> envelopeDOf toBe anchorRingOf(stroke) and NOT the bandRingOf(stroke) (the band there is now wide, so the non-equality has teeth) — the D-09 gate is pressure-based, never tick-based. Add a second pin "a pen profile with recorded ticks still draws the pressure band": pressureStroke(freshId, { anchors: [...], pointTicks: [0, 0, 1, 2, 3] }) -> envelopeDOf toBe bandRingOf(stroke) (per-sample real pressure, replay never runs). Do not modify the existing pieces.
    Constraints: no watch mode; no new fixtures beyond the existing helpers; never start the dev server; no engine, store, Studio or persisted file touched — git status must show exactly the four files listed in files_modified.
  </action>
  <verify>
    <automated>pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts src/components/physic-paint/view/aquarelleLiftRibbon.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts && pnpm --dir app run typecheck</automated>
  </verify>
  <done>
    The Select resolver returns the replayed band for a recorded mouse stroke with pointTicks (polygon equal to buildStrokeBand, at least 2x the no-ticks sentinel width) and the twin without ticks keeps the shipped width; the vector overlay keeps the anchor envelope for the all-sentinel profile with ticks and the pressure band for a pen profile with ticks; the eight listed suites and app typecheck are green; git status shows exactly the four files; the SUMMARY records artist Studio UAT as PENDING.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| recorded stroke (points/pointTicks, restored from .mce) -> band geometry | Document-provided sample data plus recorded 60 Hz ticks drive an in-process pure computation; the polygon is display chrome only (never persisted, never exported, never a hit-test input). |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
|-----------|--------|-----------|----------|-------------|-----------------|
| T-261210-qvw-01 | Tampering (display integrity) | replayMousePressure (aquarelleStrokeBand.ts) | medium | mitigate | Total validation before any arithmetic: ill-sized/non-finite/non-monotonic ticks, non-finite coordinates or bad aspect return null and the shipped sentinel law runs; the shared station core additionally drops non-finite radii (aquarelleLiftRibbon.ts:143, T-261029-eur-01). Pinned by Task 1 tests 3 and 6. |
| T-261210-qvw-02 | Tampering (stale render) | strokeBandCache stamp (aquarelleStrokeBand.ts:290) | low | mitigate | No stamp change needed: pointTicks mutations always ride an aquarelleStrokesRevision bump (aquarelleRecordState.ts:1593) and the restore path carries pointTicks (2940); pinned by the Task 1 revision-change cache pin. |
| T-261210-qvw-03 | Denial of Service (render cost) | buildStrokeBand radiusOf closure | low | mitigate | The replay is gated to sentinel strokes (skipped entirely when every sample has real pressure), runs once per build (O(n), same n as the existing station loop) and maps steps through a Map keyed by point identity; the cached path is unchanged. |
| T-261210-qvw-SC | Tampering (supply chain) | package installs | low | accept | No package-manager installs and no new dependency in this plan (the recurrence is read from the vendored engine; no imports added); no legitimacy gate needed. |
</threat_model>

<verification>
All commands run from the repo root; paths are app-relative inside the efx-motion-editor filter. Never watch mode; never start the dev server.

- Band law + replay pins: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeBand.test.ts`
- Affected overlay/selection suites: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleStrokeSelection.test.ts src/components/physic-paint/engine/VectorPathOverlay.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.visibility.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.lasso.test.ts src/components/physic-paint/engine/ScriptStrokeOverlay.altDuplicate.test.ts`
- Geometry + ring laws untouched: `pnpm --filter efx-motion-editor exec vitest run src/components/physic-paint/view/aquarelleLiftRibbon.test.ts src/components/physic-paint/engine/aquarelleFootprint.test.ts`
- App typecheck: `pnpm --dir app run typecheck`
- Scope check: `git status --short` shows exactly the four files in files_modified — no engine/package, store, Studio or document file changed.
- Artist Studio UAT (PENDING in the SUMMARY, never claimed passed): a mouse-drawn (no pen pressure) stroke's Preview/Select band and wireframe band hug the live painted width instead of the thin minimum; the first dab is the 0.45 start size; fast strokes visibly thin the band (rigger thins more than round); pen strokes look exactly as before; a stroke with no recorded timing keeps the shipped thin sentinel band.
</verification>

<success_criteria>
- replayMousePressure reproduces the engine recurrence: first step { 0.45, 0 }; straight constant-speed lines converge to speed -> v and sim -> clamp(1.05 - 0.1v, 0.9, 1) within the pinned tolerances; malformed inputs return null, never throw, never NaN.
- A sentinel mouse stroke with pointTicks draws a band at the engine's painted width (29.2 px half-width on the canonical 12 px round fixture at v=1, vs the 6.7 px shipped minimum), with the brush's speed-thin factor applied (rigger 0.92 at v=1).
- Pen strokes, real-pressure samples, vector/anchor strokes, lift and untimed sentinel strokes are byte-identical to HEAD; the 261210-ptw mouse identity pin and the purity pin stay green unmodified.
- The cache serves the fresh polygon across a revision change with no stamp edit; the Select resolver and the vector overlay gate are pinned at the caller level.
- No engine/package, store, Studio or persisted change; no new signal; exactly the four listed files modified.
- Focused suites (band, selection, VectorPathOverlay, ScriptStrokeOverlay trio, lift ribbon, footprint) and pnpm --dir app run typecheck are green.
- The SUMMARY records the artist's Studio UAT as PENDING with the rows above; never claimed passed.
</success_criteria>

<output>
Create `.planning/quick/261210-qvw-mouse-stroke-preview-fidelity-milestone-/261210-qvw-01-SUMMARY.md` when done
</output>
