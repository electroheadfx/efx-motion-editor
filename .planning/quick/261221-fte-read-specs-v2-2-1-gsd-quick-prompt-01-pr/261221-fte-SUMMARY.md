---
phase: 261221-fte
plan: 01
subsystem: paint-engine
tags: [replace, relief, erode, lightness-drive, pressure, speed-ema, layer-merge, shader, gl, probe, medium-engine, solid-bristle, app-plumbing, skill-docs]

# Dependency graph
requires:
  - phase: 67
    provides: display surface shader family (displaySurfaceFS / displaySurfaceLayerFS), relief field, the RG16F per-stroke Emboss marker
  - phase: 261220-owk
    provides: progressive per-stroke Replace ceiling (canonical reliefReplace 0..100, engine lambda = canonical/100, pre-deposit erode gate inside if (reliefAmount > 0), relief-replace-pair probe scene)
provides:
  - "Per-dab lightness drive: replace = P.reliefReplace * s.replaceDrive; pen s.replaceDrive = 1 - clamp(q.p, 0, 1) (inverted: light touch replaces, hard press stacks); pressureless pointer speedDrive(s.replaceSpeed) from a dedicated ~0.15 s EMA (REPLACE_SPEED_SMOOTHING = 1 / 0.15, factor 1 - exp(-sdt * SMOOTHING)), anchors REPLACE_SPEED_LO 1.0 / REPLACE_SPEED_HI 4.0 doc-heights/s, linear; starts at 0 so the landing dab stays additive; HeldDab snapshots replaceDrive; never reads simPressure / sizePr / s.speed"
  - "Eight Medium surface preset bags set reliefReplace: 100 (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint); the pen preset stays 0; an absent key stays additive identity; P.reliefReplace stays the per-brush ceiling"
  - "Layer per-texel replace weight: layerFilm / motionFilm attachment 0 is [HALF_FLOAT_RG, ...] (x cover, y replace-weight numerator lambda*cover); bristleCoverLayerFS uReplaceW writes o0 = vec4(target, uReplaceW * target, 0.0, a); strokeLayerMotionFilmFS replaceB = mlbFieldY(uCoverR, uv); slbReplaceW in STROKE_LAYER_BLUR, layerReplaceW = clamp(lateralWeight(uEdgeFade) * slbReplaceW(uCoverL, uv), 0.0, 1.0) in STROKE_LAYER_ALPHA; both strokeLayerReliefFS arms and the live reliefAt read (1.0 - layerReplaceW(uv)); scalar uLayerReplace and both Engine binds retired; sampler budget 11/15/12/16 unchanged"
  - "UI: reliefReplace row leaves AQUARELLE_PARAM_ROWS and the top bar (slider + CSS optional hide tiers removed); the Render tab (RightPanelLightTab.tsx, Brush & tip section) carries a mixed-case Replace row 0..100, Medium/acrylic context only, default 100, between Pressure size and Tip blur, writing canonical reliefReplace through setAquarelleParam / commitAquarelleSelectionParam; Water/Lift tools and the Watercolor context never render it; AQUARELLE_GLOBAL_KEYS + record state keep the key"
  - "Probe: relief-replace-pair keeps its 2048-sheet pair rows with pen-shaped zero-pressure samples, adds the pen pressure ramp row (light -> hard, inverted drive) and the pointer speed sweep row at 0.5 / 1 / 3 / 5 doc-heights/s (mouse-shaped q.p = -1 samples); harness pins; skill docs updated"
affects: [67, efx-paint-emboss-light, efx-paint-solid-bristle, medium-engine-probe]

# Actuals (#2632) — chars/4 over the realized diff (same scale as the plan's estimate.tokens 45000)
actuals:
  tokens: 33864
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 35446e69a92893d433094a4c28639e56f8de66c0
plan_head_after: 73f279d99c231241f11b0949b07eb1013b2c5911

tech-stack:
  added: []
  patterns:
    - "Per-dab lightness drive: processInput computes replaceDrive per sample (pen 1 - clamp(q.p, 0, 1) inverted; pointer speedDrive(replaceSpeed) on a dedicated ~0.15 s EMA separate from the s.speed pressure EMA); stamp() multiplies the brush ceiling P.reliefReplace by s.replaceDrive; HeldDab snapshots/restores replaceDrive so held dabs replay the same lambda"
    - "Per-texel layer replace weight on the existing RG attachment-0 Y lane: a float uniform uReplaceW writes lambda*cover under the existing ONE / ONE_MINUS_SRC_ALPHA blend; slbReplaceW / mlbFieldY / layerReplaceW reconstitute the same scalar the dab wrote (live = committed = re-render exact), no new sampler"
    - "Render-tab Replace row: SliderStepper studioBar 0..100 beside Pressure size, visibility gated to the acrylic medium and off Water/Lift tools; canonical reliefReplace written through the shared canonical writers"

key-files:
  created: []
  modified:
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/playground/shaders.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/src/playground/shaders.test.ts
    - packages/efx-watercolor/src/playground/edgeBlur.test.ts
    - packages/efx-watercolor/src/playground/motionLayer.test.ts
    - packages/efx-watercolor/src/playground/coverageLifecycle.test.ts
    - packages/efx-watercolor/src/playground/solidMarker.test.ts
    - packages/efx-watercolor/src/playground/scattering.test.ts
    - packages/efx-watercolor/src/playground/brushes.test.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx
    - app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
    - app/src/components/physic-paint/physicsPaintStudio.css
    - app/src/components/physic-paint/view/RightPanelLightTab.tsx
    - app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
    - app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
    - app/src/components/physic-paint/view/brushGroupMedium.test.ts
    - app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
    - app/src/components/physic-paint/view/aquarelleToolFamily.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/stores/aquarelleBrushResponses.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-emboss-light/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-solid-bristle/references/surface-law.md
    - .claude/skills/efx-paint-solid-bristle/references/seams-and-files.md
    - .claude/skills/efx-paint-solid-bristle/references/verification-gates.md

key-decisions:
  - "Chosen start anchors (recorded in the skill docs, pending live UAT calibration): REPLACE_SPEED_LO 1.0 / REPLACE_SPEED_HI 4.0 doc-heights/s, linear, on the dedicated ~0.15 s replaceSpeed EMA (REPLACE_SPEED_SMOOTHING = 1 / 0.15); the pen pressure curve is linear 1 - clamp(q.p, 0, 1)"
  - "The drive is derived only from recorded sample positions, timestamps and pressure (EMA starts at 0, no wall-clock or s.speed input) so replay computes the same drive as the live stroke; HeldDab snapshots replaceDrive"
  - "The per-dab varying lambda rides the layer film's RG attachment-0 Y lane (bristleCoverLayerFS uReplaceW under the existing ONE / ONE_MINUS_SRC_ALPHA blend, motion-blurred via mlbFieldY, read by slbReplaceW / layerReplaceW in both strokeLayerReliefFS arms and the live reliefAt arm); the scalar uLayerReplace uniform and its Engine binds are retired; budget 11/15/12/16 holds"
  - "The Replace row lands in the Render tab (RightPanelLightTab.tsx, Brush & tip, between Pressure size and Tip blur), Medium/acrylic context only, 0..100 default 100, mixed-case label; the top bar row + its optional CSS hide tiers are removed; AQUARELLE_GLOBAL_KEYS and record state keep the canonical key"
  - "The pen-ramp probe phase pins pressureSize 0 and restores SOLID_PRESSURE_SIZE after, so the inverted drive is measured without the dynamic-size confound (the default tuning grows the radius with pressure; the light overlay's erode must reach the same footprint as the p = 0.9 underlayer)"

patterns-established:
  - "A per-dab varying Replace level is carried per texel on the layer film's existing RG attachment-0 Y lane, so live = committed = re-render exact without a new sampler"
  - "A drive law isolated from the dynamic-size law: the drive reads raw pen pressure / a dedicated speed EMA, never simPressure, sizePr or s.speed"
  - "Probe drive rows compare a driven overlay against a zero-ceiling twin on a fresh sheet (byte-identical digests at slow speed, erode at fast speed)"

requirements-completed: [fte-01, fte-02, fte-03, fte-04]

coverage:
  - id: D1
    description: "Per-dab lightness drive — pen s.replaceDrive = 1 - clamp(q.p, 0, 1) (inverted), mouse/touch speedDrive(s.replaceSpeed) on the dedicated ~0.15 s EMA (LO 1.0 / HI 4.0), first sample replaceSpeed = 0 / replaceDrive additive, HeldDab snapshot/restore, stamp() const replace = P.reliefReplace * s.replaceDrive inside the owk erode gate; never reads simPressure / sizePr / s.speed"
    requirement: fte-01
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/relief.test.ts src/playground/brushes.test.ts"
        status: pass
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair + assertion script (penRamp end.peak > start.peak, end.mean > start.mean; speedSweep 0.5/1 byte-identical twins, 3/5 erode, 5 > 3)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Per-brush ceiling — BRUSH_PRESETS reliefReplace: 100 on the eight Medium surface response bags (pen preset 0), P.reliefReplace still the ceiling, absent key additive identity; probe straightLine(y, p) pair rows at zero pen pressure + solidLandingParams pins canonical reliefReplace 0; package + app bag pins"
    requirement: fte-02
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/brushes.test.ts src/playground/relief.test.ts + pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleBrushDefaults.test.ts src/components/physic-paint/view/aquarelleToolFamily.test.ts src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts"
        status: pass
      - kind: integration
        ref: "relief-replace-pair pair/lone rows at 0 / 50 / 100 + absent-key pair (assertion script: pair0 > 1.5 lone0, ratios in [0.85, 1.15], ordered peaks, absent pair equals row 0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Layer per-texel replace weight — RG attachment 0 on layerFilm / motionFilm (HALF_FLOAT_RG), uReplaceW bind in bristleLayerInk, slbReplaceW / layerReplaceW / mlbFieldY, strokeLayerReliefFS both arms and live reliefAt read (1.0 - layerReplaceW(uv)), scalar uLayerReplace removed, per-texel clamped 0..1, sampler budget 11/15/12/16"
    requirement: fte-03
    verification:
      - kind: unit
        ref: "pnpm --dir packages/efx-watercolor exec vitest run src/playground/shaders.test.ts src/playground/edgeBlur.test.ts src/playground/motionLayer.test.ts src/playground/coverageLifecycle.test.ts src/playground/solidMarker.test.ts src/playground/scattering.test.ts src/playground/relief.test.ts"
        status: pass
      - kind: integration
        ref: "relief-replace-pair layer pair row (edgeFade 45 open layer): layerPair0.peak > layerPair100.peak > 0, layerSwitchDigest equals layerPair100Digest (assertion script); full package suite 66 files, 1620 passed | 8 skipped; neutral-identity compare PASS"
        status: pass
    human_judgment: false
  - id: D4
    description: "Render-tab Replace row + top-bar removal + probe drive rows + harness pins + skill docs + full gates — Replace row 0..100 Medium-only between Pressure size and Tip blur (canonical writer); AQUARELLE_PARAM_ROWS / PhysicsPaintTopBar / CSS hide tiers cleared; probe pen pressure ramp + speed sweep rows; harness pins; skill docs rewritten to the shipped law"
    requirement: fte-04
    verification:
      - kind: unit
        ref: "pnpm --dir app exec vitest run src/components/physic-paint/view/aquarelleParamVisibility.test.ts src/components/physic-paint/view/PhysicsPaintTopBar.test.ts src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts src/stores/aquarelleBrushResponses.test.ts src/components/physic-paint/view/brushGroupMedium.test.ts (7 files, 215 passed) + pnpm --dir app exec tsc --noEmit + pnpm --dir packages/efx-watercolor run check"
        status: pass
      - kind: integration
        ref: "pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts (238 passed) + neutral-identity run + compare.mjs PASS"
        status: pass
    human_judgment: false
  - id: D5
    description: "Live Studio UAT — the 11 spec acceptance rows (pen light/hard/ramp, mouse fast/slow/ramp, Opacity < 100 + Edge blur > 0 open layer, Cmd+drag, old recorded stroke / undo-redo / re-render, UI, Emboss 0)"
    requirement: fte-04
    verification: []
    human_judgment: true
    rationale: "Artist live visual UAT rows are user-side and pending — automation (headless probe, unit pins, screen evidence) cannot judge the visible look; never claimed complete by the executor"

duration: 30min
completed: 2026-12-21
status: complete
---

# Phase 261221-fte Plan 01: Per-dab lightness drive — pressure/speed owns Replace

**The Replace slider becomes a per-brush maximum driven per dab by lightness: pen pressure inverted (light touch replaces, hard press stacks), the pressureless pointer by a dedicated ~0.15 s speed EMA (`speedDrive` linear 1.0 → 4.0 doc-heights/s), multiplied into `const replace = P.reliefReplace * s.replaceDrive;` inside the owk erode gate; the layer path carries the per-dab weight per texel on the existing RG attachment-0 Y lane (`uReplaceW` → `slbReplaceW` / `layerReplaceW` / `mlbFieldY`, the scalar `uLayerReplace` retired), the Replace row moves from the top bar to the Render tab's Brush & tip section (Medium only), and the `relief-replace-pair` probe adds a pen pressure ramp and a pointer speed sweep.**

## Performance

- **Duration:** 30 min
- **Started:** 2026-12-21T11:30:42Z (ledger written 12:30 +0100)
- **Completed:** 2026-12-21T12:01Z (final task commit 12:58:21 +0100 = 11:58:21Z)
- **Tasks:** 3/3
- **Files modified:** 32 (630 insertions / 310 deletions); 1 planning artifact added (this SUMMARY)

## Accomplishments

- **Task 1 — per-dab lightness drive** (`66d124b9a`):
  - `Engine.ts`: constants `REPLACE_SPEED_SMOOTHING = 1 / 0.15`, `REPLACE_SPEED_LO = 1.0`, `REPLACE_SPEED_HI = 4.0`; `function speedDrive(speed)` returning `clamp((speed - REPLACE_SPEED_LO) / (REPLACE_SPEED_HI - REPLACE_SPEED_LO), 0, 1)`; `Stroke.replaceSpeed` / `Stroke.replaceDrive` and `HeldDab.replaceDrive`; both stroke literals initialise `replaceSpeed: 0, replaceDrive: 0`; in `processInput` the first sample sets `s.replaceSpeed = 0; s.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : 0;`; per-sample `s.replaceSpeed += (len / sdt - s.replaceSpeed) * (1 - Math.exp(-sdt * REPLACE_SPEED_SMOOTHING));` (after the `s.speed` EMA) and `s.replaceDrive = q.p >= 0 ? 1 - clamp(q.p, 0, 1) : speedDrive(s.replaceSpeed);`; the held queue snapshots `replaceDrive: s.replaceDrive`, the flush restores `s.replaceDrive = dab.replaceDrive` and restores the pre-flush drive afterwards; `stamp()` computes `const replace = P.reliefReplace * s.replaceDrive;` feeding the existing owk erode gate.
  - `brushes.ts`: `reliefReplace: 100` on the eight Medium surface response preset bags (bristle-round, bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid, bristle-solid-paint); the pen preset stays 0.
  - `probe.ts`: `straightLine(y, p = 0.75)` gains the pressure parameter, `reliefReplacePairEntry` paints its pair rows with `straightLine(y, 0)` (zero pen pressure → inverted drive 1 → lambda = ceiling); `solidLandingParams` spreads the preset defaults then pins canonical `reliefReplace: 0` so non-pair solid scenes stay byte-identical.
  - Tests (RED first): `relief.test.ts` drive pins (constant literals, `speedDrive` body, first-sample literals, EMA line and ordering after the `s.speed` EMA, `HeldDab` snapshot/restore, negative guards `not.toContain('simPressure')` / `not.toContain('sizePr')`, `REPLACE_SPEED_SMOOTHING` count 2); `brushes.test.ts` + `aquarelleBrushDefaults.test.ts` / `aquarelleToolFamily.test.ts` / `aquarelleRecordState.sessionMemory.test.ts` / `brushGroupMedium.test.ts` bag 100s; `harness.test.ts` pins.
- **Task 2 — layer per-texel replace weight** (`b91c7e72e`):
  - `Engine.ts`: `motionFilm` and `layerFilm` attachment 0 become `[HALF_FLOAT_RG, HALF_FLOAT_R, HALF_FLOAT_R]`; `bristleInk` / `bristleLayerInk` take a `replace` argument, the stamp dab loop passes `replace`, and `bristleLayerInk` binds `gl.uniform1f(c.u.uReplaceW!, replace);`; the merge pass 3 and drawDisplay `uLayerReplace` binds removed; the scalar uniform gone from Engine.ts.
  - `shaders.ts`: `STROKE_LAYER_MOTION` gains `mlbFieldY(sampler2D fieldTex, vec2 uv)` (17-tap triangle-weighted average reading `.y`, border renormalised on wsum); `STROKE_LAYER_BLUR` gains `slbReplaceW(sampler2D coverTex, vec2 uv)` (the `slbCover` 16-tap ring delta kernel on `.y`); `STROKE_LAYER_ALPHA` gains `float layerReplaceW(vec2 uv)` returning `clamp(lateralWeight(uEdgeFade) * slbReplaceW(uCoverL, uv), 0.0, 1.0)`; `strokeLayerMotionFilmFS` writes `o0 = vec4(coverB, replaceB, 0.0, 0.0)` with `float replaceB = mlbFieldY(uCoverR, uv);`; `bristleCoverLayerFS` declares `uniform float uReplaceW;` and writes `o0 = vec4(target, uReplaceW * target, 0.0, a);`; both `strokeLayerReliefFS` arms read `(1.0 - layerReplaceW(uv))`; `displaySource` layer arm declares `float layerReplaceW = 0.0;`, assigns it under `if (layerCover > 1e-4)`, and its `reliefAt` reads `(1.0 - layerReplaceW)`; `uniform float uLayerReplace;` removed from all shader sources.
  - Tests: `shaders.test.ts`, `edgeBlur.test.ts`, `motionLayer.test.ts`, `coverageLifecycle.test.ts`, `solidMarker.test.ts`, `scattering.test.ts`, `relief.test.ts` — kernel literal counts moved (16-loop / ring angle / ring step / `sum * (1.0 / 16.0)` / early-return 2→3; 17-tap 2→3), RG attachment-0 asserts, `uReplaceW` write literal, `(1.0 - layerReplaceW(uv))` arms, `uLayerReplace` absent, `uReplaceW` bind after `uCoverTarget`.
- **Task 3 — Render-tab Replace row + top-bar removal + probe drive rows + skill docs** (`73f279d99`):
  - `aquarelleParamVisibility.ts` (+ test): the `reliefReplace` row leaves `AQUARELLE_PARAM_ROWS` (twenty-two rows header); `PhysicsPaintTopBar.tsx` (+ test): the `reliefReplaceRowVisible` gate and the `physics-aquarelle-relief-replace` TopBarSlider removed; `physicsPaintStudio.css`: `.physics-paint-topbar-optional-relief-replace` removed from both hide tiers (900 / 765).
  - `RightPanelLightTab.tsx`: `const replaceRowVisible = aquarelleActiveTool.value !== 'lift' && aquarelleActiveTool.value !== 'water' && (aquarelleSelectedMediumId.value ?? DEFAULT_MEDIUM_ID) === 'acrylic';` and a `SliderStepper studioBar` Replace row (`step={1} min={0} max={100} precision={0} ariaLabel="Replace"`) between Pressure size and Tip blur, writing `setAquarelleParam('reliefReplace', value)` / `commitAquarelleSelectionParam('reliefReplace', next)`.
  - App tests updated: `AquarelleGlobalsPanel.test.ts`, `physicsPaintRightPanelPaperSingleHome.test.ts`, `physicsPaintRightPanelModuleGate.test.ts`, `aquarelleBrushResponses.test.ts`, `PhysicsPaintTopBar.test.ts`, `aquarelleParamVisibility.test.ts`, `brushGroupMedium.test.ts` (Rule 1 — `RightPanelLightTab.tsx` added to the real-param-writer file list).
  - `probe.ts`: helpers `RELIEF_REPLACE_SWEEP_SPEEDS = [0.5, 1, 3, 5] as const`, `reliefReplaceDriveEntry(strokeSize, points, replace, mutationOffset)`, `pressureRampLine(y, n = 21)` (`p: 0.05 + 0.9 * t`), `speedSweepLine(y, speed)` (`intervals = Math.max(2, Math.round((LINE_X1 - LINE_X0) / (speed / 60)))`, `p: -1`); capture adds `penRamp: { start; end }` and `speedSweep: Array<{ speed; endStats; endZeroCeilingStats; digest; zeroCeilingDigest }>`; the scene block paints the pen ramp (thick `straightLine(driveY, 0.9)` zero-ceiling underlayer, then `pressureRampLine(driveY)` at Replace 100; stats boxes `driveBox(0.15, 0.30)` start / `driveBox(0.70, 0.85)` end) and the speed sweep loop (each speed: underlayer + `speedSweepLine(driveY, speed)` at 100 → endStats / digest; fresh sheet underlayer + twin Replace 0 → endZeroCeilingStats / zeroCeilingDigest, over `driveBox(0.55, 0.85)`), then the drive rows in the report spread.
  - `harness.test.ts`: new it `quick 261221-fte: registers the pen-ramp and speed-sweep drive rows` (13 `expectContains` pins; harness 238 passed).
  - Skill docs: `.claude/skills/efx-paint-emboss-light/SKILL.md`, `.claude/skills/efx-paint-solid-bristle/SKILL.md`, `references/surface-law.md`, `references/seams-and-files.md`, `references/verification-gates.md` rewritten to the shipped law (ceiling + per-dab drive + per-texel weight + Render-tab row + probe rows; anchors LO 1.0 / HI 4.0 linear on the ~0.15 s EMA; pen curve linear 1 − clamp(q.p); 11 pending live UAT rows).

## Task Commits

Each task was committed atomically:

1. **Task 1: Per-dab lightness drive — inverted pen pressure, mouse speed EMA, Medium presets 100** - `66d124b9a` (feat)
2. **Task 2: Per-texel layer replace weight — RG Y lane, slbReplaceW / layerReplaceW / mlbFieldY, drop scalar binds** - `b91c7e72e` (feat)
3. **Task 3: Render-tab Replace row, top-bar removal, drive probe rows, skill docs** - `73f279d99` (feat)

**Plan metadata:** not committed here — the orchestrator handles the docs-artifact commit (Step 8).

Measured from the plan ledger (`$(git rev-parse --git-dir)/gsd-plan-head-before-261221-fte-01` = `35446e69a92893d433094a4c28639e56f8de66c0`): `commits: 3`, HEAD after = `73f279d99c231241f11b0949b07eb1013b2c5911`.

## Files Created/Modified

- `packages/efx-watercolor/src/playground/Engine.ts` — `REPLACE_SPEED_SMOOTHING` / `REPLACE_SPEED_LO` / `REPLACE_SPEED_HI`, `speedDrive`, `Stroke.replaceSpeed` / `replaceDrive`, `HeldDab.replaceDrive`, `processInput` EMA + per-sample drive, `stamp()` `const replace = P.reliefReplace * s.replaceDrive;`, `bristleInk` / `bristleLayerInk` `replace` + `uReplaceW` bind, RG attachment 0 on `layerFilm` / `motionFilm`, both scalar binds removed
- `packages/efx-watercolor/src/playground/shaders.ts` — `slbReplaceW`, `layerReplaceW`, `mlbFieldY`, `bristleCoverLayerFS` `uReplaceW` + RG `o0`, `strokeLayerMotionFilmFS` RG `o0`, `strokeLayerReliefFS` + `displaySource` `(1.0 - layerReplaceW(uv))`, `uLayerReplace` removed
- `packages/efx-watercolor/src/playground/brushes.ts` — eight Medium surface bags `reliefReplace: 100` (pen stays 0)
- `packages/efx-watercolor/src/playground/relief.test.ts` — drive pins + layer-weight pins + `uLayerReplace` absence
- `packages/efx-watercolor/src/playground/shaders.test.ts` — per-texel weight pins, no scalar Replace uniform
- `packages/efx-watercolor/src/playground/edgeBlur.test.ts` — `slbReplaceW` kernel pins / counts
- `packages/efx-watercolor/src/playground/motionLayer.test.ts` — `mlbFieldY`, `replaceB`, RG attachment 0
- `packages/efx-watercolor/src/playground/coverageLifecycle.test.ts` — attachment-0 RG pin
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — `uReplaceW` marker pins
- `packages/efx-watercolor/src/playground/scattering.test.ts` — kernel literal counts
- `packages/efx-watercolor/src/playground/brushes.test.ts` — bag 100s, pen 0
- `app/src/components/physic-paint/view/aquarelleParamVisibility.ts` — `reliefReplace` row removed (twenty-two rows)
- `app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts` — row table / counts updated
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.tsx` — Replace gate + slider removed
- `app/src/components/physic-paint/view/PhysicsPaintTopBar.test.ts` — hide tiers / labels / retired ids updated
- `app/src/components/physic-paint/physicsPaintStudio.css` — optional-relief-replace tier selector removed (900 / 765)
- `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — Render-tab Replace row (0..100, Medium only, between Pressure size and Tip blur)
- `app/src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts` — counts / ordering updated
- `app/src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts` — module gate updated
- `app/src/components/physic-paint/view/brushGroupMedium.test.ts` — `RightPanelLightTab.tsx` added to the real-param-writer list (Rule 1)
- `app/src/components/physic-paint/view/aquarelleBrushDefaults.test.ts` — Medium landing values 100
- `app/src/components/physic-paint/view/aquarelleToolFamily.test.ts` — family bag expectations
- `app/src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts` — session memory expectations
- `app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts` — Render-tab Replace slider props
- `app/src/stores/aquarelleBrushResponses.test.ts` — response key list
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — `straightLine(y, p)`, `reliefReplaceDriveEntry`, `pressureRampLine`, `speedSweepLine`, `RELIEF_REPLACE_SWEEP_SPEEDS`, pen ramp + speed sweep scene rows and capture, `solidLandingParams` pin
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — drive row registration pins (238 passed)
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — progressive Replace / per-dab drive law, gates
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` — router row
- `.claude/skills/efx-paint-solid-bristle/references/surface-law.md` — progressive Replace law paragraph + per-dab drive
- `.claude/skills/efx-paint-solid-bristle/references/seams-and-files.md` — seams row updated
- `.claude/skills/efx-paint-solid-bristle/references/verification-gates.md` — gates + 11 pending UAT rows

## Decisions Made

- **Chosen anchors** (recorded in the skill docs; pending live UAT calibration): `REPLACE_SPEED_LO = 1.0`, `REPLACE_SPEED_HI = 4.0` doc-heights/s, linear, on the dedicated ~0.15 s `replaceSpeed` EMA (`REPLACE_SPEED_SMOOTHING = 1 / 0.15`); the pen curve is linear `1 − clamp(q.p, 0, 1)`.
- **Drive depends on recorded data only**: positions, timestamps, pressure; EMA starts at 0 (landing dab additive); no wall-clock, no `s.speed`, no `simPressure` / `sizePr`; `HeldDab` snapshots `replaceDrive` so held dabs replay the same λ.
- **Per-texel layer weight on the existing RG Y lane**: `uReplaceW` writes `λ·cover` under the existing ONE / ONE_MINUS_SRC_ALPHA blend, `mlbFieldY` motion-blurs it, `slbReplaceW` / `layerReplaceW` reconstitute the blob's weight in `STROKE_LAYER_ALPHA`; both relief arms and live `reliefAt` read `(1.0 - layerReplaceW(uv))`; scalar `uLayerReplace` retired; no new sampler (budget 11/15/12/16).
- **Render-tab Replace row**: Medium/acrylic context only, Water/Lift excluded, 0..100 default 100, mixed-case label, between Pressure size and Tip blur; top-bar row and hide tiers removed; `AQUARELLE_GLOBAL_KEYS` + record state keep the canonical key.
- **Pen-ramp probe fixture isolation**: the ramp phase pins `pressureSize: 0` and restores `SOLID_PRESSURE_SIZE` before the speed sweep (see Deviation 2).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] `brushGroupMedium.test.ts` seam-audit pin missed the new Render-tab writer**
- **Found during:** Task 3 (app test run)
- **Issue:** The seam audit test enumerates the files that write an aquarelle param through the canonical writers; the new Render-tab Replace row in `RightPanelLightTab.tsx` is such a writer and the hard-coded list did not include it.
- **Fix:** Added `'RightPanelLightTab.tsx'` to the list in `brushGroupMedium.test.ts` with a comment pointing at the moved Replace row.
- **Files modified:** `app/src/components/physic-paint/view/brushGroupMedium.test.ts`
- **Verification:** 7 Task-3 app test files pass (215 tests); `pnpm --dir app exec tsc --noEmit` exit 0.
- **Committed in:** `73f279d99` (Task 3 commit)

**2. [Rule 1 - Bug] Pen-ramp probe row isolated from the dynamic-size law (`pressureSize: 0` for the ramp phase)**
- **Found during:** Task 3 (acceptance assertion `penRamp end>start peak` failed with the plan's literal scene)
- **Issue:** With the default tuning (`DEFAULT_SOLID_TUNING.pressureSize = SOLID_PRESSURE_SIZE = 50`), `solidPressureRadius` grows the pen footprint with real pressure: the `p = 0.9` underlayer radius ≈ 0.0253 doc while the light overlay at `p = 0.05` is ≈ 0.0149 doc. The light overlay's erode then only reached the centre strip; the un-eroded underlayer shoulders inside the wide stats box (`RELIEF_REPLACE_PAIR_PAD = 0.06`) owned the box `peak`, so the start box read `peak 0.00758 > end 0.00678` — the inverted pressure drive was masked by the dynamic-size law.
- **Fix:** In the `relief-replace-pair` scene, the pen-ramp phase wraps its two strokes with `engine.setSolidTuning({ pressureSize: 0 })` and restores `engine.setSolidTuning({ pressureSize: SOLID_PRESSURE_SIZE })` before the speed sweep (the speed sweep is pointer-driven, no pen pressure). Comments in `probe.ts` explain the confound; the drive assertions are unchanged.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** Re-run — penRamp start `{ mean 0.0001515, peak 0.0007687, roughness 6.13e-6 }` vs end `{ mean 0.0006842, peak 0.005028, roughness 2.71e-5 }` → both `end > start` assertions pass; the full assertion script prints `relief-replace-pair assertions OK`.
- **Committed in:** `73f279d99` (Task 3 commit)

**3. [Rule 3 - Out of scope] Pre-existing app vitest failures in unrelated files**
- **Found during:** Task 3 (full app suite)
- **Issue:** `app/src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed: `TypeError: scratchCtx.getImageData is not a function` at `PhysicsPaintReferenceGhost.ts:119` / 230) and `app/src/lib/projectIoFailureDialog.test.ts` (1 failed: wiring pin `expected 1 to be 2`, only one `reportLatchedIoFailure` call site in `src/lib/autoSave.ts`); a flaky timeout in `physicPaintBridge.test.ts` was also observed during a full run. Pre-existing, unrelated to this plan's app diff (zero diff at those files and their sources between `35446e69a` and HEAD).
- **Fix:** Not fixed (scope boundary) — logged to `deferred-items.md` in this phase directory; excluded from this plan's gate judgement.
- **Files modified:** none
- **Verification:** Re-run at HEAD: `Test Files 2 failed (2) | Tests 9 failed | 23 passed (32)` in those two files alone.
- **Committed in:** not applicable (out of scope)

---

**Total deviations:** 3 documented (1 test pin fix, 1 probe fixture-isolation bug fix, 1 out-of-scope pre-existing failure log)
**Impact on plan:** No law changed. The only fixture change is the pen-ramp phase's `pressureSize: 0` pin (restored afterwards), required to measure the inverted pressure drive without the dynamic-size confound; all plan assertion thresholds and pins hold.

## Gate Matrix — Commands Run and Results

| Gate | Command | Result |
| --- | --- | --- |
| Package typecheck | `pnpm --dir packages/efx-watercolor run check` | exit 0 |
| Package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 66 files passed, 1620 passed | 8 skipped (1628) |
| Probe harness | `pnpm --dir packages/efx-watercolor exec vitest run probe/medium-engine/harness.test.ts` | 238 passed |
| relief-replace-pair probe | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate relief-replace-pair --scenario relief-replace-pair` | `MEDIUM-ENGINE CAPTURED`, 2048x2048 |
| relief-replace-pair assertions | `node -e` assertion script over `/tmp/medium-engine/relief-replace-pair.json` (owk rows + layer pair + pen ramp + speed sweep) | `relief-replace-pair assertions OK` |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| Task-3 app tests | `pnpm --dir app exec vitest run` (7 files: aquarelleParamVisibility, PhysicsPaintTopBar, AquarelleGlobalsPanel, physicsPaintRightPanelPaperSingleHome, physicsPaintRightPanelModuleGate, aquarelleBrushResponses, brushGroupMedium) | 7 files passed, 215 passed |
| Neutral identity compare | `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` | `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)` |
| App suite (full) | `pnpm --dir app exec vitest run` | 9 failed in 2 pre-existing unrelated files (deviation 3), rest passed |

### relief-replace-pair probe outcome

- **Verdict:** `MEDIUM-ENGINE CAPTURED`; sheet 2048x2048 (scenario default).
- **Pair / lone rows** (peak / mean / roughness, digest):

| Row | replace | peak | mean | roughness | digest |
| --- | --- | --- | --- | --- | --- |
| pair 0 | 0 | 0.018951 | 0.001884 | 0.000082 | 3c0715de |
| pair 50 | 50 | 0.000978 | 0.000143 | 0.000006 | 215d25ce |
| pair 100 | 100 | 0.000490 | 0.000071 | 0.000003 | 5202370e |
| lone 0 | 0 | 0.009491 | 0.000934 | 0.000041 | 16c8985d |
| lone 50 | 50 | 0.000976 | 0.000141 | 0.000006 | a2fadbd3 |
| lone 100 | 100 | 0.000490 | 0.000071 | 0.000003 | 5db27646 |
| pair absent-key | null | 0.018890 | 0.001875 | 0.000086 | 754b7818 |

- **Ratios / ordering:** pair0/lone0 = 1.997 (> 1.5); pair50/lone50 = 1.002; pair100/lone100 = 1.000 (both inside [0.85, 1.15]); pair peaks ordered 0 > 50 > 100; lone peaks ordered 0 > 50 > 100; λ 50/100 peaks > 0.
- **Switch / replay invariance:** `switchStats[i]` JSON-equal `rows[i].stats` and `switchDigests[i] === rows[i].digest` for all 7 rows; `replayDigests[i] === rows[i].digest` and `replayStats[i]` JSON-equal `rows[i].stats`.
- **Absent-key equality:** `absentPairStats` JSON-equal `rows[0].stats`; `absentPairDigest` = `3c0715de` = row 0 digest (fresh-sheet repaint at row 0's position).
- **Layer pair (edgeFade 45, open layer):** `layerPair0 { peak: 0.012123, mean: 0.001202, roughness: 0.000051 }`, `layerPair100 { peak: 0.000493, mean: 0.000071, roughness: 0.000003 }`; ordering `layerPair0.peak > layerPair100.peak > 0`; `layerPair0Digest d7f2515c`, `layerPair100Digest a714eaa4`, `layerSwitchDigest a714eaa4` (equal after setParams back to 0).
- **Pen-pressure ramp** (zero-ceiling underlayer + `pressureRampLine` at Replace 100, pressureSize 0):

| Box | mean | peak | roughness |
| --- | --- | --- | --- |
| start (0.15..0.30) | 0.0001515 | 0.0007687 | 0.0000061 |
| end (0.70..0.85) | 0.0006842 | 0.005028 | 0.0000271 |

  `end.peak > start.peak` and `end.mean > start.mean` — the inverted drive replaces at the light start and stacks at the hard end.

- **Pointer speed sweep** (velocity v in doc-heights/s; driven overlay at Replace 100 vs zero-ceiling twin in the 0.55..0.85 box):

| v | end mean | zero-ceiling mean | end digest | zero-ceiling digest |
| --- | --- | --- | --- | --- |
| 0.5 | 0.0025868 | 0.0025868 | 684388bf | 684388bf (byte-identical) |
| 1 | 0.0025660 | 0.0025660 | 5afb2433 | 5afb2433 (byte-identical) |
| 3 | 0.0006638 | 0.0024762 | 95cc7050 | ac3b7fef (erodes) |
| 5 | 0.0005600 | 0.0023768 | 8342e937 | 13ec639e (erodes more than 3) |

- **Screen evidence only (never asserted equal):** `liveScreenDigest 5de0758e`, `committedScreenDigest facde034`, `screenPairDiffValue { differingBytes: 17739, maxAbsDelta: 44, p95AbsDelta: 13 }`.

### Guardrail note

- **Erode gate untouched:** `const replace = P.reliefReplace * s.replaceDrive;` feeds the owk gate `if (reliefAmount > 0) { if (replace > 0) ... }`; the pre-deposit erode still sits strictly before the deposit inside the positive relief half; `replace = 0` skips the erode draw entirely (byte-identical additive deposit).
- **λ = 0 identity:** every non-Medium bag and every absent key stays additive; neutral-identity baseline PASSES (all 12 fields equal).
- **Undo:** the erode draw sits inside the dab's own touch — one undo restores relief and paint together.
- **Live = committed = re-render:** the per-texel weight rides the RG Y lane through `uReplaceW` → `mlbFieldY` → `slbReplaceW` → `layerReplaceW`; both `strokeLayerReliefFS` arms and the live `reliefAt` arm read `(1.0 - layerReplaceW(uv))`; recorded params replay canonical `reliefReplace` per stroke through `toEngineParams`.
- **No new shader family, target or sampler:** `uReplaceW` is a float uniform; display sampler budget 11/15/12/16 unchanged (`decalNormal.test.ts` untouched).
- **Canonical key intact:** `AQUARELLE_GLOBAL_KEYS` and record state keep `reliefReplace`; `params.ts` unchanged (`clamp01(canonical / 100)` mapping already shipped).
- **Out of scope untouched:** the unified law, Cmd relief softening, the Watercolor context, non-Medium preset bags and the blender tool (separate quick).

## Pending Live UAT Rows (user-side — NOT claimed complete by automation)

1. **Pen, light pressure, Medium response over a bump → live:** the bump is planed; the stroke leaves its thin own slab (λ → max where pressure is light).
2. **Pen, hard pressure → live:** thickness adds — the additive path.
3. **One stroke, pressure ramp light → hard → light → live:** the replace level progresses along the stroke (replace → stack → replace); no steps, no seam.
4. **Mouse fast stroke over a bump → live:** the bump is planed (λ → max).
5. **Mouse slow stroke → live:** additive — today's look.
6. **Mouse slow → fast ramp → live:** the drive progresses along the stroke.
7. **Opacity < 100, Edge blur > 0 (open layer) → live + committed + re-render:** live = committed — the per-texel weight survives merge pass 3 and the live `reliefAt`.
8. **Cmd+drag → live:** relief softening unchanged (signed dig untouched).
9. **Old recorded stroke / undo-redo / re-render → re-render:** absent key = 0 → byte-identical; replay parity.
10. **UI → live:** no Replace row in the top bar; the Render tab shows `Replace` (0..100, default 100, Medium context only); Watercolor context unchanged.
11. **Emboss 0 → live:** Replace inert (the erode stays inside `if (reliefAmount > 0)`).

## Known Stubs

None — no placeholder values, no unwired data sources.

## Threat Flags

None — no new trust boundary, endpoint, file access or schema change. The plan's threat register mitigations (T-261221-fte-01..07, plus T-261221-fte-SC no new dependency) are implemented and pinned: both drive arms clamped 0..1 and the multiply inside the owk erode gate (`relief.test.ts` drive pins, negative guards on `simPressure` / `sizePr`); EMA factor `1 - Math.exp(-sdt * REPLACE_SPEED_SMOOTHING)` stays in (0, 1) and `speedDrive` clamps 0..1; the drive derives from recorded data only (replay/switch digest equality in the probe assertion script); `layerReplaceW` clamped 0..1 with identical `(1.0 - layerReplaceW(uv))` formula live / committed; `reliefReplace` canonical 0..100 bounded (`toEngineParams clamp01(canonical / 100)`, row `min=0 max=100`, one control surface); `uReplaceW` is a float uniform and the per-texel weight rides the existing RG Y lane — no new sampler, budget 11/15/12/16; no new dependency.

## Issues Encountered

- The pen-ramp assertion failure under the default dynamic-size tuning (see Deviation 2) — diagnosed as the growth law narrowing the light overlay's erode relative to the underlayer; solved by pinning `pressureSize: 0` for the ramp phase only and restoring `SOLID_PRESSURE_SIZE` before the speed sweep.
- Pre-existing app vitest failures in `PhysicsPaintReferenceGhost.test.ts` and `projectIoFailureDialog.test.ts` (Deviation 3) — out of scope, logged to `deferred-items.md`.

## Auth Gates

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 261221-fte / 01 executed; all three task commits on `gsd/phase-67-decal-relief-paper-grain`; working tree clean apart from this SUMMARY and `deferred-items.md` (not committed here — the orchestrator handles the docs-artifact commit).
- Pending: the 11 live UAT rows above (artist sign-off); no code blocker.
- Deferred (out of scope): the two pre-existing app test failures in `deferred-items.md`.

---
*Phase: 261221-fte*
*Completed: 2026-12-21*

## Self-Check: PASSED

- SUMMARY file exists: `.planning/quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/261221-fte-SUMMARY.md` (frontmatter `status: complete`)
- Task commits are ancestors of HEAD: `66d124b9a`, `b91c7e72e`, `73f279d99`
- All 32 source/probe/doc files listed under key-files exist in the working tree
- Measured: `commits: 3` from ledger `35446e69a92893d433094a4c28639e56f8de66c0` to `73f279d99c231241f11b0949b07eb1013b2c5911`

---

## UAT approval (2026-12-21)

**Artist UAT: APPROVED (2026-12-21)** — live Studio verification approved the
pending rows above: light-touch progressive Replace (inverted pen pressure /
mouse speed drive), the Render-tab Replace row, the per-texel layer weight and
the probe rows.
