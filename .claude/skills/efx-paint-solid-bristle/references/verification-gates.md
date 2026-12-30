# Verification gates

- Solid Bristle laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/surfaceLaw.test.ts src/playground/solidTuning.test.ts
  src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts
  src/playground/tipHeading.test.ts src/playground/engineTipHeading.test.ts` plus
  `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` on both
  sampler paths — mixed-sheet isolation, marker coverage tracks the paint
  mark, Emboss 0 exactly flat and monotone above, the 261203-h8x bars, one
  motif per path/size/direction (no phase, pressure-free), determinism. Live
  rows approved 2026-12-07/08: the study read, the bundled tips, the Medium
  panel rows repaint live (tuning is session-only, defaults remain the
  recoverable bag)
- Dynamic size (UAT approved 2026-12-09; quick 261221-kwj, UAT approved 2026-12-21):
  the gate is the eight Medium surface responses (`SURFACE_BRISTLE_RESPONSE_IDS`
  — bristle-round/Gouache, bristle-acrylic, bristle-impasto-soft,
  bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid,
  bristle-solid-paint); quick 261224-j3y: the surface base is pressure-invariant
  (`pressureTaperFactor` = 1 → base = `size[1]`) so the px addition is the ONLY
  pressure-size term — `diameter(p) = brushPx + maxPx·p`, and Max size 0 = exactly
  the Brush size at every pressure; `'pen'` and `'round'` keep the preset
  `pressureSize` exponent taper and still return 0; a mouse/trackpad always
  paints the Size-set base; a pen at full pressure paints base + row px; the
  cursor ring and the stroke band grow with the same law and the same
  working-height scale; live = committed at the default 50 (now applies to all
  8). Pins: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/solidPressureSize.test.ts src/playground/solidTuning.test.ts
  src/playground/brushBridge.test.ts` + `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleRecordState.solidPressureSizeRecord.test.ts
  src/components/physic-paint/engine/aquarelleFootprint.test.ts
  src/components/physic-paint/view/aquarelleStrokeBand.test.ts`; all 8 live
  UAT rows artist-approved 2026-12-21 (contract Acceptance table: Gouache pen
  Pressure size 0 vs 500; Acrylic / Impasto soft / Impasto hard / Chalk /
  Fiber soft same law; Solid Bristle / Solid paint unchanged; cursor ring on
  Gouache; mouse no addition; Pen 1B / Watercolor unchanged; change the row
  with strokes painted → keep recorded footprint; re-render / reopen /
  replay) — see the 261221-kwj SUMMARY
- Pressure-invariant surface base + Max size (quick 261224-j3y; live UAT rows
  PENDING): `pressureTaperFactor(brushId, pressure, exponent)` in `bristles.ts`
  (package-root re-export) returns 1 for the eight Medium surface responses and
  `Math.pow(clamp01(finite ? pressure : 0), exponent)` for every other brush;
  all three mirrors call it (`Engine.brushRadius`,
  `aquarelleFootprint.ts` `brushRadius`, `aquarelleStrokeBand.ts`
  `paintRadiusDocFor`) — base = `size[1]·sizeMult·0.8` at every pressure for
  the 8, so Max size 0 = exactly the Brush size and `diameter(p) = brushPx +
  maxPx·p` (10 + 300 → 10 / 40 / 130 / 310 px at p = 0 / 0.1 / 0.4 / 1);
  watercolor responses / Pen 1B keep the exponent taper. Dual-band slider on
  ONE 512 px track (`trackMax = primaryMax`): yellow thumb = (Brush size + Max
  size)/512 pinned at the track end when the sum exceeds 512 (400 + 300 →
  width 112/512), blue thumb still reaches 512, merged at 512, Max size 0 hides
  the yellow thumb; pointer/grab on the 512 grid (secondary at fraction 1 with
  primary 400 → 112). Visible label 'Max size' in the readout label, the
  active-band aria-label and the dead Medium settings label; field names
  (`pressureSize`, `solidPressureSize`) untouched. Pins: `pnpm --dir
  packages/efx-watercolor exec vitest run src/playground/bristles.test.ts
  src/playground/solidTuning.test.ts src/playground/solidPressureSize.test.ts
  src/playground/engineTraceSpacing.test.ts
  src/playground/projectionPressureSize.test.ts` + `pnpm --dir app exec vitest
  run src/components/physic-paint/engine/aquarelleFootprint.test.ts
  src/components/physic-paint/view/aquarelleStrokeBand.test.ts
  src/components/shared/sliderStepperBands.test.ts
  src/components/shared/SliderStepper.test.tsx
  src/components/physic-paint/view/PhysicsPaintTopBar.test.ts`. Trace spacing
  re-derived: Size 1 Bristle Round 1.8066 px at widthFactor 1, 0.9033 px
  floored at 0.5 (amountScale 1.10706); projection delta 0.074074 (ratio
  1.478). Live UAT rows PENDING (see the 261224-j3y SUMMARY): 10 + 300 linear
  read; 50 + 0 exactly 50 px all 8; 'Max size' label + aria; pinned/merged/
  hidden yellow thumb; replay / bake identical.
- Pressure-size preview ring (quick 261230-fum; live UAT rows PENDING): the
  cursor draws a second concentric ring in 30% gray (#4d4d4d) behind the white
  ring — the full-pressure reach (Brush size + Max size) — only in the
  dual-band Brush context (tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS tip) and
  only when strictly larger than the white footprint (Max size 0 / unknown
  height / full pen pressure → no ring). Pins: `pnpm --dir app exec vitest run
  src/components/physic-paint/engine/aquarelleFootprint.test.ts
  src/components/physic-paint/engine/aquarelleLayerContract.test.ts`; live rows:
  double ring on hover with Max size > 0 (inner white = Brush size, outer gray
  = reach); Max size 0 → white only; pen pressed grows the white ring to the
  gray ring, coalescing at full pressure; crosshair inside the gray ring when
  Brush size is tiny; watercolor / Pen / Blender / Lift single ring only; gray
  legible on the current paper/photo.
- Corner tip law (UAT approved 2026-12-11): `pnpm --dir packages/efx-watercolor
  exec vitest run src/playground/lookaheadStampBuffer.test.ts
  src/playground/studyTipForeshorten.test.ts`; probe: fan bar 0 beyond-band ink
  at 40/90/150/200 px, quiet-path pigment byte identity, stamp/held/flush
  series tick-identical, scripted bake sha unchanged; live UAT on the artist's
  imported chip at ps200: no fan/block/wedge AND no draw slowdown
- Tip spacing (quick 261213-tpo, UAT approved 2026-12-13): `pnpm --dir
  packages/efx-watercolor exec vitest run
  src/playground/engineTipOffset.test.ts` plus `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleRecordState.tipOffsetRecord.test.ts`
  — offset 1 (Brush) is never compiled and paints byte-identical to shipped;
  Spray N > 1 stamps one WHOLE-tip impression per N DOCUMENT PIXELS of travel
  (`tipOffsetDabAllowed`; first contact always stamps, the chip is never
  stretched); Projection (0) stamps exactly one dab per stroke (live and
  replay); the corner-offset twin never selects shipped corner bytes; the
  record gate writes 0 / N per response and nothing for Brush or Pen 1B
- Solid Tuning persistence (quick 261213-tpo L6): `pnpm --dir app exec vitest
  run src/efx-paint/document/paintDocumentSolidTuning.test.ts
  src/components/physic-paint/engine/documentLightGesture.test.ts
  src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts`
  — absent ≡ default parse identity, exact-member fail-closed, clamp +
  revision-idempotent writer, one ledger entry per gesture, the tuning cache
  term at all three revision sites
- Progressive Replace (quick 261220-owk, per-dab drive quick 261221-fte):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/relief.test.ts src/playground/shaders.test.ts
  src/playground/params.test.ts src/playground/mediums.test.ts
  src/playground/brushes.test.ts src/playground/edgeBlur.test.ts
  src/playground/motionLayer.test.ts` — canonical `reliefReplace` 0..100
  ceiling (default 100 on the eight Medium preset bags), λ = canonical/100,
  the per-dab drive pins (pen `1 − clamp(q.p, 0, 1)`, pressureless-pointer
  `speedDrive` on the dedicated ~0.15 s EMA against LO 1.0 / HI 4.0,
  `replace = P.reliefReplace * s.replaceDrive`, never `simPressure` /
  `sizePr` / `s.speed`), the erode strictly before the deposit inside `if
  (reliefAmount > 0)`, replace = 0 skips the erode draw, the RG Y-lane weight
  tokens (`uReplaceW`, `o0 = vec4(target, uReplaceW * target, 0.0, a)`,
  `replaceB = mlbFieldY(uCoverR, uv)`, `slbReplaceW`, `layerReplaceW`,
  `(1.0 - layerReplaceW(uv))`); app pins: `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  src/stores/aquarelleBrushResponses.test.ts` — no top-bar / table Replace
  row; the Render-tab row (Medium context only, 0..100, first after the Brush &
  tip header before Tip blur — the Pressure size row moved to the top bar,
  quick 261221-lqu — canonical writer); probe gate `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-replace-pair --scenario relief-replace-pair` (default 2048 sheet —
  the neighbour's fix-drain active rect reaches the adjacent box on 1024):
  overlapping strokes at λ 0 / 50 / 100, lone twin rows, pair-0 > 1.5× lone-0,
  pair/lone ratios inside [0.85, 1.15] at 50 and 100, ordered peaks, neutral
  identity at 0 (absent-key pair equals row 0), row switch + replay digests
  equal, layer pair ordering + switch digest, the pen-pressure ramp (end peak
  / mean > start), the speed sweep 0.5 / 1 / 3 / 5 doc-heights/s (0.5 and 1
  byte-identical to their zero-ceiling twins, 3 and 5 erode, 5 more than 3),
  live/committed screen digests recorded as evidence only; neutral-identity
  run + `compare.mjs neutral-identity` PASS. Live UAT rows (artist-approved
  2026-12-21): pen light → live; pen hard → live; pen ramp light → hard → light →
  live; mouse fast over a bump → live; mouse slow additive → live; mouse slow
  → fast ramp → live; Opacity < 100 + Edge blur > 0 open layer live =
  committed → live + committed + re-render; Shift+drag → live; old recorded
  stroke / undo-redo / re-render → re-render; UI (no top-bar Replace row,
  Render tab Replace 0..100 default 100 Medium only, Watercolor unchanged) →
  live; Emboss 0 Replace inert → live.
- Relief grain leveling (quick 261222-fhh, live UAT rows 1-13 approved
  2026-12-22) + thickness pressure taper (quick 261222-sdc, 4 live UAT rows
  approved 2026-12-22) + pressure-thickness gain (quick 261225-gdd, live UAT
  rows PENDING):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/toothGate.test.ts src/playground/relief.test.ts
  src/playground/solidMarker.test.ts src/playground/solidMotif.test.ts
  src/playground/scattering.test.ts
  src/playground/coverageLifecycle.test.ts src/playground/underlayPickup.test.ts
  src/playground/pressureThickness.test.ts`
  — MEDIUM_BURIAL_THICKNESS 8 ids + burialThickFor, LEVEL_BASE / REPLACE_KEEP_BASE
  / levelRadiusPx clamp, visRelief / visColorFn / paintedWeight / evalBase
  literals + TS twins, SOLID_HEIGHT burial under ONE `uBurialOn > 0.5` gate
  (`buryPress` smoothstep(0.25, 0.60, uPressure), `buryGain` = `clamp(uReliefPressure,
  0, 1)`, `buryFromPress` through the `thicknessGain` twin · `interiorMask`;
  `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` (surface gather
  only) and bound in `bindGather` from `clamp(this.params.reliefPressure, 0,
  1)`; neutral / extended gathers carry none), `reliefTaper` numerics +
  `thicknessGain` numerics (0 → 0, 25 → 0.5 R, 50 → R bit-for-bit, 75 →
  0.5 + 0.5 R, 100 → exactly 1, non-finite t → r) + `RELIEF_PRESSURE_DEFAULT`
  0.5, `RELIEF_TAPER_LOW` 0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI`
  0.60 / `RELIEF_TAPER_HIGH`, `reliefPress = thicknessGain(P.reliefPressure,
  solidFilm ? 1 : basePress)` at both `reliefAmount` sites (`basePress =
  bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`; dig
  `thicknessGain(P.reliefPressure, solidDig ? 1 : reliefTaper(pr))`),
  `ridgeAmount` pre-gain + `uRidgeAmount` + the widened positive gate
  `reliefAmount > 0 || (bristle && ridgeAmount > 0)`, `uPaperFond` + `fondComp` + `paperFondAligned`, the RGBA16F marker B
  lane (`uMarkerBurial` ×3, `uSolidLiveBurial`, pool-0
  sixth slot `HALF_FLOAT_RGBA`, `captureWhole` 4 channels, `uploadWhole`
  gl.RGBA), Law 2 layer (`uLevelActive`, `uLevelBase` / `uKeepBase` /
  `uLevelRadiusPx` / `uBurialThick`, `liveReliefEq` bound on unit 7 for the
  surface-layer display only — 16-unit sampler budget unchanged, no 17th
  sampler), Law 2 direct (`bristleReliefUnifiedFS`, `unifiedFBO`,
  `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead` in
  `docTargets()`, `uCoverTarget`, `uStrokeFilmRead`, `uReliefStart`, `dBase`
  never reads `tCur`), `uReliefRead` unit 13 binds. Probe gate: `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
  --scenario tooth-burial` (v3 rows 1-12: row 8 `corrScreenPaperLuma`
  diagnostics on TONED paper, row 9 pressure taper sweep on COLD paper, row 10
  `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) +
  `node packages/efx-watercolor/probe/medium-engine/compare.mjs
  neutral-identity` PASS.
- Medium pressure-thickness gain (quick 261225-gdd; live UAT rows PENDING):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/pressureThickness.test.ts src/playground/toothGate.test.ts
  src/playground/edgeRidge.test.ts src/playground/solidMarker.test.ts
  src/playground/relief.test.ts src/playground/params.test.ts
  src/playground/mediums.test.ts src/playground/brushes.test.ts` — `thicknessGain`
  numerics + `RELIEF_PRESSURE_DEFAULT` 0.5, `Params.reliefPressure` default 0.5
  + `DEFAULT_PARAMS` order, params `clamp01(/ 100)` canonical mapping,
  `MediumParamKey` `'reliefPressure'`, 8 Medium presets + Pen 1B 50, both
  `reliefAmount` sites (`basePress` → `reliefPress = thicknessGain(P.reliefPressure,
  solidFilm ? 1 : basePress)`; dig `thicknessGain(P.reliefPressure, solidDig ?
  1 : reliefTaper(pr))`), `ridgeAmount` pre-gain, `uRidgeAmount` in both relief
  mains + four surface permutations (`edgeTerm = uRidgeAmount * uReliefEdge *
  RIDGE_GAIN * ridgePress(uEdgePress) * e`), `uRidgeAmount` binds (direct
  unified + `bristleReliefPass` trailing param + `bristleReliefErode` 0), the
  widened gate `reliefAmount > 0 || (bristle && ridgeAmount > 0)`,
  `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` after
  `uSolidBurialThick` and bound unconditionally in `bindGather`
  (`clamp(this.params.reliefPressure, 0, 1)`), the burial twin `buryPress` /
  `buryGain` / `buryFromPress` with `interiorMask` outside the gain; app pins:
  `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  src/components/physic-paint/view/mediumSelection.test.ts
  src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  src/components/physic-paint/view/brushGroupMedium.test.ts
  src/components/physic-paint/view/aquarelleToolFamily.test.ts
  src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  src/stores/aquarelleBrushResponses.test.ts` — the Paint tab Relief group
  `Pressure thickness` row after Edge thickness (Relief group order Emboss →
  Edge thickness → Pressure thickness, `BRISTLE_MEDIA` acrylic paint context
  only, 0..100 step 1 via GlobalSlider defaults), no top-bar / Render-tab
  slider, `reliefPressure` record + bags + preset defaults (50), play-script
  snapshot 50 / 75, legacy bag fallback 0.5. Live UAT rows PENDING (see the
  261225-gdd SUMMARY): Pressure thickness 0 = flat thickness whatever the
  pressure, the ridge still visible; 0 = paper grain stays visible at full
  contact pressure (Emboss > 0, Replace > 0); 50 = today's look exactly; 100 =
  full thickness at light pressure and the gather burial buries the paper grain
  across the stroke interior; 25 / 75 intermediates; Edge thickness ridge
  unchanged at 0 / 50 / 100; light vs hard pressure sweep at 75 and 100; grain
  burial vs contact pressure at 0 / 50 / 100; live = committed on surface and
  layer strokes; Play Script replay with recorded reliefPressure and an old
  project at 50; Undo.
- Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab
  Relief row artist UAT revision 2026-12-23; ridge height revision 2
  2026-12-23 `RIDGE_GAIN` 128.0, live UAT rows approved 2026-12-23):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/edgeRidge.test.ts src/playground/toothGate.test.ts` —
  `RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8,
  `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `RIDGE_PRESS_POW` 2,
  `RIDGE_BASE_SPLIT` 0.25, the `RIDGE_GLSL` `ridgeEdge` + `ridgePress`
  literals, `ridgePress` / `ridgeBasePress` TS twins, `uReliefEdge` /
  `uEdgePress` / `uRidgeAmount` / `uTiltAcross` / `edgeTerm` with
  `ridgePress(uEdgePress)` in
  the direct unified path (`bristleReliefUnifiedFS`), the historical relief
  (`bristleReliefFS`) + four surface permutations, the layer path
  (`bristleReliefPass` + `strokeLayerReliefFS` + `liveReliefEq`),
  `bristleReliefErode` binds `uReliefEdge` 0 / `uEdgePress` 0 / `uRidgeAmount`
  0, the Engine
  `uEdgePress = clamp(pr, 0, 1)` + `uRidgeAmount = ridgeAmount` binds (direct
  unified + `bristleReliefPass` forwarding) and tilt plumbing (`s.tiltX` /
  `s.tiltY`, `HeldDab.tiltX` /
  `.tiltY`, `dabTiltX` / `dabTiltY`, `bindGather` `uTiltAcross`),
  `Params.reliefEdge` default 0, params `clamp01(/ 100)` canonical mapping,
  `MediumParamKey` + record defaults, 8 Medium surface presets `reliefEdge: 20`
  vs Pen 1B 0; app pins:
  `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  src/components/physic-paint/view/mediumSelection.test.ts
  src/components/physic-paint/view/aquarelleBrushDefaults.test.ts
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  src/components/physic-paint/view/aquarelleRecordState.sessionMemory.test.ts
  src/components/physic-paint/view/brushGroupMedium.test.ts
  src/components/physic-paint/view/aquarelleToolFamily.test.ts` — the Paint tab
  Relief group `Edge thickness` row beside Emboss (`AQUARELLE_PARAM_ROWS`,
  `BRISTLE_MEDIA` acrylic paint context only, 0..100 step 1 via GlobalSlider
  defaults, canonical writer, Relief group order), the Render tab carries
  Replace alone (`physicsPaintRightPanelPaperSingleHome.test.ts` pins the
  absence), the top bar carries no `reliefEdge` slider, the `reliefEdge`
  record + bags + preset defaults; probe gate row 11 `edge-ridge` inside
  `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  tooth-burial --scenario tooth-burial` (ladder 0 / 50 / 100 + interiorSplit
  base-split pins, pressure 0 vs 1, pressureSplit — l100 contrast p = 0.5 vs
  p = 1 non-collapse, study tip masked-zero + positive-mask ridge rise, tilt
  symmetry / favored > opposite / monotone 20-40-60 / flip / linear
  arithmetic, replay digest, live = committed layer parity) +
  `compare.mjs neutral-identity` PASS. Live UAT rows approved 2026-12-23:
  Edge thickness 0 = no rim; 50 = visible lip along the contour; 100 = very high; light vs
  hard pressure with the ridge MORE pressure-sensitive than the base (edge
  contrast at p = 1 >= p = 0.5); pen tilted left vs right -> the leaning
  side's lip is higher and flips with the tilt direction; vertical pen/mouse
  -> symmetric; knife/imported tip -> the lip follows the jagged contour;
  undo; opacity / edge blur layer live = committed; Edge thickness row visible
  in the Paint tab Relief group beside Emboss for acrylic.
- Water dilution law (quick 261223-nih; live UAT rows 1-8 approved 2026-12-23):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/toothGate.test.ts src/playground/relief.test.ts
  src/playground/edgeRidge.test.ts` — `RELIEF_DILUTE_GAIN` 0.25,
  `RELIEF_DILUTE_MAX` 0.5, `reliefDilute(wetAmount)` = `clamp(GAIN * wetAmount,
  0, MAX)`, non-finite -> 0, `brushGroupOf(preset: Pick<BrushPreset, 'group'>)`,
  `drawRelief` / `reliefErode` trailing `round` arg default 0 forwarded to
  `bindFootprint`, the Engine brush case (after `brushWet`: `if (wet > 0 &&
  brushGroupOf(b) === 'watercolor') this.reliefErode(dx, dy, dr * (1 + 0.12 *
  b.wetRound), angle, reliefDilute(wet), dryness, grainThr, b.wetRound)`) and
  water case (`const dilute = reliefDilute(amp); if (dilute > 0)
  this.reliefErode(dx, dy, dr, angle, dilute, dryness, grainThr,
  Math.max(b.wetRound, 0.3))`), one touch via `brushWet`'s `touch(stampRect(...,
  1.5))`; probe gate row 12 `water-dilute` inside `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
  --scenario tooth-burial` (Medium control digest = row 11 ladder level-50 arm,
  watercolor-brush / Water-tool overlap drop + outside identity, water-amount
  monotone 20 -> 80, Water tool pressure monotone 0.4 -> 1.0, Pen 1B identity,
  replay, capture `dilute` `gain` / `max`) + `compare.mjs neutral-identity`
  PASS. Live UAT rows approved 2026-12-23: Edge thickness 20 (Pen 1B 0) -> ridge present,
  thinner than at 50; watercolor tool across a thick Medium stroke -> emboss
  fades where the watercolor passed while paint dilutes as before; the same with
  the Water tool; a higher Water row -> stronger dilution, lower -> weaker, a
  light pass leaves a visible remnant; Medium stroke alone unchanged (no
  self-dilution); Cmd+Z restores relief and paint together; re-render / replay
  identical; Eraser (Lift) unchanged.
- §4.2 run value-jitter bands (quick 261223-pep; live UAT rows 4/4 approved 2026-12-23):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/bristles.test.ts src/playground/scattering.test.ts` — dark
  18 % of runs `m = 0.94 + rng() * 0.05` (0.94–0.99), light 12 %
  `m = 1.02 + rng() * 0.04` (1.02–1.06), neutral `else`
  `m = 0.96 + rng() * 0.08` (0.96–1.04) unchanged; pick thresholds 0.18 / 0.3,
  ±4 % fibre jitter, 6 header draws (one multiplier draw in every band) + 8
  per-bristle draws; geometry slots identical across bands (same draws → same
  geometry); the constant-stream pins m = 1.0 / 0.98 and the
  `const level = -Math.log(vj)` / `float level = -log(state.w)`
  flat-absorbance pins in scattering.test.ts. Probe gate: `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
  --scenario tooth-burial` — every row verdict and every row reading outside
  row 8 unchanged from the pre-change capture (rows 2-6 and 9 were already
  false; row 7 / 10 / 11 / 12 true; row 12.pass true), `digestPigment` /
  `digestWhite` / `digestTransparent` + `row7.reliefReplaceZero` paint / ink
  digests re-baselined (recorded in the pep SUMMARY), `digestPaper` (mode 1
  renders the paint) and `digestRelief` (a tiny colour-gated pickup drift
  through the carrier's `samePaint` liftGate — `pickup → load →` gather
  coverage) re-baselined, row 8 screen / T diagnostics recorded not failed.
  Live UAT rows approved 2026-12-23: single Medium strokes on white paper (Gouache,
  Acrylic, Impasto hard) → no dark ribbon inside the stroke, only subtle ±4 %
  fibre texture; repaint over a stroke that showed bands → no band appears;
  bristle-streak look unchanged (no flat plastic stroke); replay / re-render
  identical.
- Bristle stroke end-cap law (end-cap-du-brush, UAT APPROVED 2026-12-25):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/endCapTail.test.ts` (11 tests) — live ending: held look-ahead
  flushed plain, the held tail replayed at the anchor radius (~99 px), the
  capped catch-up dab at the body radius, nothing below 0.9× body radius after
  the anchor; the body before the ending tick equals a stream truncated at the
  anchor; recovery toEqual the hold-disabled baseline; a gentle fade pins to
  the anchor; constant pressure byte-identical; the 96/97 tail-budget
  re-baseline; UAT #3 tiny geometry (1 px / 50 px) straight / curved / abrupt:
  every dab 20.5 px on the smoothed path; scripted/replay parity. Live UAT row
  (APPROVED 2026-12-25): Solid Bristle, Brush size 1 px, Pressure size 50, pen
  fast-move + release — the end keeps the body width and closes with the
  normal cap like the start; constant-pressure strokes unchanged.
- Surface routing counts stay pinned (six `isSurfaceBristleResponse` sites,
  three `isBristleResponse` sites; `pen` excluded)
- A probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render).
