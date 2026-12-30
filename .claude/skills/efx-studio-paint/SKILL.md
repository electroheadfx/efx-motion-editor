---
name: efx-studio-paint
description: EFX Motion Studio paint engine — entry point and skill router for every paint/compositing change (Physic Paint, Studio watercolor washes, acrylic bristle media). Owns the one dab law (pigment replacement with coverage, the Body cliff) and routes to the focused paint skills (router table in SKILL.md): efx-paint-edge-layer, efx-paint-fibers, efx-paint-emboss-light, efx-paint-solid-bristle, efx-paint-parity-cache, efx-paint-photo-placement, efx-paint-decal-relief, efx-paint-auto-color, efx-paint-editor-composite. Keywords: paint, Studio, Physic Paint, watercolor, acrylic, bristle, compositing, live vs committed, capture merge, auto-color, photo placement, Blend tool, Blender tool, blendStrength, dilution, blendLaw, blendSpread, uBlend, pigment-free Medium stroke, dabBlend, blendIgnoreMask, uBlendIgnoreMask, Ignore paint mask, photo placement pickup canvas, photoBaseBound, uPhotoBase, photoBaseRaster, basePickupActive, relief, emboss, edge layer, parity, photo reveal, photo reveal mode, aquarellePhotoRevealEnabled, cycleAquarelleColorMode, aquarelleColorMode, photo reveal brush mode, hold to show photo, bare R colour mode cycle, photoPrint, photoFluid, watercolor fluid reveal, Cmd plain print, AQTL v16, setPhotoBase, photo base, ForegroundBackgroundSwatch, FG thumb trigger, data-auto-color-trigger, PhysicsPaintAutoColorMenu, PhysicsPaintAutoColorPanels, RightPanelColorModesTab, Color modes tablist, sidebar Color sub-tabs, data-color-mode, autoColorSprayDisabled, one background, ImagePlus, SprayCan, Image, 288 px four-accordion menu, spray Cmd print, Medium print over paint, photo opacity = brush opacity, uPrintOpacity, photoBaseOpacity, photoPrintBasePlacements, full-opacity print source, Dab brush, dab brush toggle, aquarelle-param-group-dabBrush, aquarelle-dab-brush-toggle, AquarelleGlobalsPanel, dab brush paint mode, normal-colour projected dab, dab normal colour, aquarelleDabBrushEnabled, setAquarelleDabBrushEnabled, isDabBrushResponseId, isWatercolorResponseId, WATERCOLOR_RESPONSE_IDS, photoSprayArmed, setPhotoSprayArmed, photo spray vs dab brush, dab brush per response, per-response dab memory, response session memory, AQUARELLE_PHOTO_TIPS_DEFAULTS, resetAquarelleDabBrushDefaults, first visit dab defaults, Paint-tab Reset dab defaults, scripts keep the dab, autoColorPhotoSourceAvailable, effectiveAutoColorSource, Auto-color Photo source from the document Photo Reference, aquarelleColorModeFrom, dab group locked in spray/reveal. Load FIRST before touching the aquarelle engine (@efxlab/efx-watercolor), its Studio layers, the key/sheet path, the capture merge, brush/mutation recording, medium records, or anything that changes what the paint looks like.
---

# EFX Studio Paint — core law and skill router

## What this covers

The Studio's paint surface is ONE engine (`@efxlab/efx-watercolor`, vendored
playground engine) used by every medium: watercolor washes and the acrylic
bristle brush are parameterisations of the same deposit. The app never paints
with a second engine and never composites paint outside the engine's own laws.

Documents that own the shipped behaviour:

- this skill — the core law and the router;
- the nine focused paint skills (table below), each small and carrying its
  own laws + `references/` (load the skill, then the reference it names — do
  not load everything);
- `Skill("spike-findings-efx-motion-editor")` — the measured spike laws
  (`references/coverage-composite.md`, `references/bristle-deposit.md`) and the
  headless-Chrome measurement harness.

If a change touches "what the paint looks like", it is governed by this family.

## The one law: a dab REPLACES pigment

`Engine.coverageDeposit` (non-bristle) and `Engine.bristleInk` (bristle/acrylic)
both composite each dab source-over INSIDE the pigment layers:

    ink   <- ink   * (1 - a) + C * a     (attenuate the settled/mobile underlayer, add the carried pigment)
    fixed <- fixed * (1 - a)             (the SAME weight on the settled pool)
    cover <- cover * (1 - a) + T * a     (T = Body's film opacity x the carried alpha)

Consequences, and they are not negotiable:

- Paint over dried paint is a REPLACEMENT weighted by the dab's coverage `a`,
  never a product of two films. Multiplying two sheets' transmittances reads
  dark and is wrong; lerping them by their own darkness alpha reads opaque and
  is wrong.
- Across a stroke the committed base survives by exactly `1 - cover`
  (the cover channel is the union of every dab's `a`).
- **The base term is floored (261220-f3y).** In the base-over composite
  `t' = t_sheet x t_base^(1 - cover)` the base transmittance is floored at
  `fromSRGB(1/255)` (`1/255/12.92`) BEFORE the pow: an exact-zero base
  annihilates the paint (`pow(0, x) = 0` for any cover < 1) and `pow(0.0, 0.0)`
  is undefined in GLSL (a full-core dab read black on a pure-black photo
  pixel). Base bytes >= 1 are untouched (byte-identical). ONE law, THREE sites
  that move together: `displayFS` mode 4 (live over committed), the
  capture-merge LUT (`physicsPaintRotoAlphaMerge.ts`
  `coverageCompositeLuts`), the photo-placement bake LUT
  (`physicsPaintPhotoPlacementBake.ts` `photoCoverCompositeLuts`).
- The display transmittance is `ink + fixed`; the display's pigment alpha is
  `1 - min(t)` (darkness only). The retired `max(darkness, cover)` alpha term
  must not come back.
- The re-bake (`aquarelleBake`, `applyAquarelleEvents`) replays the whole
  stroke script through this same law. THE REPLAY IS THE ARBITER of the look:
  first paint must render what a re-render renders. Load
  `Skill("efx-paint-parity-cache")` before touching that path.
- **Body is ORDER, and any Body above 0 moves the WHOLE deposit into this
  composite** (non-bristle): its film weight is `bodyCurve(Body) * COVER_GAIN`
  on the `body ^ 6` curve, so a low Body deposits almost nothing — Body 25 is
  a 0.05 % film and paints BLANK (the 2026-11-21 chalk regression; probe
  `probe/chalk-deposit`). A medium record either states Body 0 (additive
  deposit: watercolor, Chalk/pastel, graphite) or a visible cover (gouache 55,
  acrylic 100). Never ship a Body on the invisible cliff, pinned in
  `mediums.test.ts`.
- **Paper tooth is display-time and thickness-gated (261220-gs6, PROJ-15 /
  D-06; artist UAT approved 2026-12-20).** Tooth visibility is a function of
  the paint's OWN thickness (the relief field `texture(uRelief, uv).x`),
  never the coverage channel: `toothVisibility(thickness) =
  toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))`,
  `TOOTH_BURIAL_THICKNESS = 0.008` raw relief units — full tooth on thin film
  (bare paper), exactly 0 at and above 0.008 (thick / stacked impasto shows
  only its own relief). ONE `TOOTH_GATE_GLSL` is interpolated only in
  `displaySource` (`toothHelpers`): `reliefTooth` wraps the four emboss taps
  (centre `c` stays raw; `reliefTooth(uv, 0) = 0` exactly) and `solidSurf`
  reads `toothVisibility(thickness)` with no floor (the Body grain row /
  `uSolidBodyGrain` / `bodyGrain` are gone — 13-key `SolidTuning`; a legacy
  `bodyGrain` bag fails closed). Deposits are pure: `reliefFS`
  `o0 = vec4(uAmount * f)`, `decalReliefFS` `max(0, uDepth * mask * t.r)` —
  the tooth is NEVER a deposit term.
- **Medium relief grain leveling (quick 261222-fhh) is the burial-thickness
  law layered on the tooth gate.** Law 1: the Medium's own burial thickness
  (`MEDIUM_BURIAL_THICKNESS` / `burialThickFor(brush.id)` — bristle-round
  0.0173, acrylic 0.0084, impasto-soft/hard 0.0250, chalk 0.0172, fiber-soft
  0.0040, solid 0.0069, solid-paint 0.0068, legacy 0.008) rides the RGBA16F
  marker's B lane and gates the display tooth through `visRelief` (closes at
  1.0·b) / `visColorFn` (closes at 1.45·b); the `SOLID_HEIGHT` deposit burial
  sits under ONE `uBurialOn` gate. Law 2: `evalBase(tS, tAvgS, cov, repW,
  lvl, keep)` equalizes a stroke's relief against the old mean (`LEVEL_BASE`
  0.85, `REPLACE_KEEP_BASE` 0.92, `levelRadiusPx = clamp(rStart · 0.45, 4,
  20)` frozen per stroke) — layer path via `strokeLayerReliefFS`
  `uLevelActive` + `liveReliefEq` on unit 7 (16-unit budget stands), direct
  path via `bristleReliefUnifiedFS` MRT into `unifiedFBO`.
- **Thickness pressure taper (quick 261222-sdc), the pressure-thickness gain
  (quick 261225-gdd) and the UAT round-1 Studio-screen display law.**
  `reliefTaper(p) = 0.28 * smoothstep(0.25, 0.60, p) + 0.72 * smoothstep(0.60,
  1.0, p)` (`toothGate.ts`, the ONE pressure authority: `RELIEF_TAPER_LOW`
  0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI` 0.60 /
  `RELIEF_TAPER_HIGH`): 0 below p = 0.25 (a light pen lays no thickness — paper
  grain visible), 0.28 at p = 0.60, 1 exactly at p = 1. Canonical
  `reliefPressure` 0..100 (Paint tab Relief group `Pressure thickness` row
  after Edge thickness, acrylic only; 8 Medium surface presets + Pen 1B default
  50, legacy 50) → `Params.reliefPressure` 0..1; `thicknessGain(t, r)` in
  `toothGate.ts` (`RELIEF_PRESSURE_DEFAULT` 0.5): `t <= 0.5 -> 2t·r`,
  `t >= 0.5 -> r + (2t − 1)(1 − r)` — anchors 0 → 0, 25 → 0.5 R, 50 → R
  bit-for-bit, 75 → 0.5 + 0.5 R, 100 → 1, non-finite t → r. Engine `reliefPress
  = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both
  `reliefAmount` sites (`basePress` = `reliefTaper(pr)` or
  `ridgeBasePress(pr, P.reliefEdge)` for a bristle; solid R = 1); the conc law
  and the pressure-free solid arms are untouched. The `SOLID_HEIGHT` gather
  burial ramp rides the same gain through `uReliefPressure`: `buryPress =
  smoothstep(0.25, 0.60, uPressure)`, `buryGain = clamp(uReliefPressure, 0,
  1)`, `buryFromPress = (buryGain <= 0.5 ? 2·buryGain·buryPress : buryPress +
  (2·buryGain − 1)(1 − buryPress)) * interiorMask` (`interiorMask` outside;
  0 → 0 burial whatever the contact pressure, 0.5 → bit-identical to the ramp,
  1 → `interiorMask`; `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS`,
  surface gather only, and bound in `bindGather` from
  `clamp(this.params.reliefPressure, 0, 1)`; neutral / extended gathers stay
  byte-identical). The Studio composites the DOM
  fond (the engine's own paperSheet at texture coefficient 1) × the tracks
  group with `mix-blend-mode: multiply`; modes 4 / 2 return BEFORE the Law 1
  paper section, so `uPaperFond` + `fondComp` pre-compensate the surface
  display against the aligned DOM fond (`lit = min(targetSrb / max(fondSrb,
  1e-4), 1)`), `neutralGate` adds `&& uPaperFond < 0.5`, `paperFondAligned` /
  `setPaperFondAligned` / `getPaperFondAligned` on the Engine + the
  `engineAdapter` `paperFondAligned` option (created engines only). Detail +
  the tooth-burial v3 probe gate (rows 1-12: row 8 `corrScreenPaperLuma`
  diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11
  `edge-ridge`, row 12 `water-dilute`): `Skill("efx-paint-decal-relief")` and
  `Skill("efx-paint-solid-bristle")` `references/surface-law.md`.
- **Medium edge-thickness ridge (quick 261222-vo7) is the border lip on the
  relief deposit, asymmetric with pen tilt; its pressure split (artist UAT
  revision 2026-12-23) makes the edge MORE pressure-sensitive than the base.**
  Surface responses only; canonical `reliefEdge` 0..100 (Paint tab Relief group
  `Edge thickness` row beside Emboss — acrylic paint context only; 8 Medium
  surface presets default 20, Pen 1B 0, legacy 0) → `Params.reliefEdge` 0..1.
  `edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e`
  (`uRidgeAmount` = the pre-gain `ridgeAmount`, the ridge EXEMPT from the
  pressure-thickness gain — bound at the direct unified site + `bristleReliefPass`,
  0 at `bristleReliefErode`; the positive deposit gate `reliefAmount > 0 ||
  (bristle && ridgeAmount > 0)` keeps the ridge at gain 0; `RIDGE_GLSL`
  `ridgeEdge(across, a, tiltAcross)` = `smoothstep(1 −
  RIDGE_WIDTH, 1, |across|) * a * clamp(1 + TILT_ASYMMETRY * uTiltAcross *
  sign(across), 0, 2)`, `ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW
  2)` on the AUTHORED pressure `uEdgePress` — never the gather's contact
  `uPressure`; `RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8;
  base `ridgeBasePress(p, reliefEdge)` = `reliefTaper(p)` unless `p >
  RELIEF_TAPER_P_HI`, then × `(1 − RIDGE_BASE_SPLIT 0.25 * reliefEdge *
  smoothstep)`; `tiltMagnitude` `min(1, m / 60)` above `TILT_THRESHOLD_DEG`
  12); carried by `bristleReliefUnifiedFS` (direct), `bristleReliefFS`
  (historical + surface permutations) and the layer path (`bristleReliefPass`
  → `strokeLayerReliefFS` + `liveReliefEq`), never by the erode or the dig;
  `reliefEdge` 0 identity; probe row 11 `edge-ridge` (pressureSplit arms).
  Revision 2 (artist UAT 2026-12-23) calibrated `RIDGE_GAIN` 2.0 → 128.0 for
  the rim height (probe l100 p=1 contrast acrylic 0.265 → 0.624; impasto-hard
  sits on its burial plateau 0.278). Detail: `Skill("efx-paint-decal-relief")`.
- **Water dilution law (quick 261223-nih) — the wet tools erode thickness on
  their wet footprint.** `dilute = clamp(RELIEF_DILUTE_GAIN 0.25 * wetAmount,
  0, RELIEF_DILUTE_MAX 0.5)` (`reliefDilute` in `toothGate.ts`), `relief ←
  relief * (1 − dilute * m(x))` drawn through `drawRelief` under ZERO /
  ONE_MINUS_SRC_COLOR (`reliefErode`) AFTER `brushWet` inside the same stamp
  rect (one Cmd+Z restores both; no new touch). `wetAmount` is the amount
  handed to `brushWet` (Water tool `amp` / watercolor brush `wet`); `m(x)` is
  the wet stamp's footprint incl. `round` (`drawRelief` / `reliefErode`
  trailing `round` arg default 0 — watercolor brush `b.wetRound`, Water tool
  `Math.max(b.wetRound, 0.3)`). Gate: the Water tool case + `brushGroupOf(b)
  === 'watercolor'` (`brushGroupOf(preset: Pick<BrushPreset, 'group'>)`); the
  8 Medium surface responses and Pen 1B (group `'acrylic'`) never dilute;
  dilute 0 draws nothing (byte-identical). The layer path is not involved;
  replay/live parity rides `eachDab`. Probe row 12 `water-dilute` (COLD paper
  between row 11 and row 8). Detail: `Skill("efx-paint-decal-relief")`.
- **Blend tool (quick 261226-qeu, the 2026-12-25 artist ruling — Blend =
  the Medium brush with the pigment off; SUPERSEDES the 261225-o78 law,
  closed UAT-failed: "it create a blur, I want paint like acrylic or
  gouache etc but without print color, just it blend with all paint
  capability: relief, edge relief, tip …") — the rail's seat after Water
  (shortcut M, `Blend` glyph; the rail Pen tool is retired).**
  The Blend stroke IS the selected Medium surface-bristle stroke with the
  palette pigment suppressed: `case 'blender':` labels right before
  `case 'brush':` in `Engine.stamp` and falls through into the brush case
  behind one per-dab switch `this.dabBlend = s.tool === 'blender'`
  (snapshotted beside `dabTilt` before the switch; `beginBristles`,
  `carrierPass`, `bindGather`, `bristleInk` and the gather consumers read
  it). Guard: a Blend dab breaks before any work unless
  `isSurfaceBristleResponse(this.brush)` AND `P.blendStrength > 0` AND
  `hasPaint || wetPeak > 0 || photoBaseBound()` (inert on a blank, dry
  sheet; `photoBaseBound()` is true only when the sole base is a photo
  base — see the photo-base pickup paragraph below). The five
  `s.tool === 'brush'` gates widen only their tool clause for `'blender'`
  (processInput, trace, the motion-blur arm, the stroke-layer gate, the
  stamp/travel paths), and `spacingFrac('blender')` joins the brush arm —
  the water/wet arms (`brushWet`, `reliefDilute`) never. `blendLaw.ts`
  (pure, zero-import): `BLEND_DILUTE_SPREAD` 0.5, `clamp01`,
  `blendWeight(w) = clamp01(w)` (non-finite → 0), `blendSpread(d) = 1 +
  BLEND_DILUTE_SPREAD × clamp01(d)` (non-finite → 1). `blendWeight` feeds
  `pickupResponse` into the carrier's `uPickupRate` and the gather's
  `uSmear` (`uRefillRate` 0); `blendSpread` multiplies the shared brush
  radius in `radius()` (`case 'blender': return this.brushRadius(pr,
  speed, widthFactor) * blendSpread(this.params.dilution)`) — dilution 0
  keeps the tip footprint 1:1, 50 → 1.25, 100 → 1.5. `uBlend` (1 on a
  Blend dab, 0 on every brush dab — the brush bytes stay identical) is
  bound twice (carrier + gather) and does four things: the carrier forces
  `wet = mix(wet, 1.0, uBlend)` and seeds the first dab from the canvas
  (`if (uBlend > 0.5 && uTravel <= 0.0) pickup = 1.0`); the three gather
  consumers (`bristleDepositFS`, `bristleCoverFS`, `bristleCoverLayerFS`)
  mix the smear wet argument to 1 (`mix(wetAt(vUv), 1.0, uBlend)`) and
  carry the blank-paper gate (`a *= smoothstep(0.55, 0.85,
  clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0, 1.0))`) — conditional on
  the `blendIgnoreMask` option below. No pigment print: `beginBristles` seeds the
  two pigment rows (`a`, `b`) all zeros on a Blend dab (the state/shape
  rows stay the brush's; `this.pigment` never enters the reservoir), and
  both the carrier and `bindGather` bind `ZERO_PIGMENT` for
  `uPigmentA/B`. The deposit stays `bristleInk` → `bristleDepositFS`
  (convex coefficient lerp `ink ← ink(1−a) + carried·a`, a = gather
  coverage — non-additive, never darker, blank stays blank). The
  `bristleSnapshot` gate reads `dabBlend ? params.blendStrength > 0 :
  params.pickup > 0`. The paint capability is the brush's own: the
  bristle gather (lanes, streaks, tooth, landing), the `SolidTuning` tip
  sampler rows, the stable tip heading, pressure size
  (`solidPressureRadius`), the dab schedule, `bristleReliefPass` + the
  edge-thickness ridge + `reliefPressure` / `thicknessGain` (the Blend
  inherits the Medium's `emboss`, `reliefEdge`, `reliefPressure`), the
  replace erode and level/burial paths. No water, no splat, no fluid
  push. Canonical keys `blendStrength` and `dilution` 0..100 default 50
  (engine 0.5). **`blendIgnoreMask` (quick 261227-ctf): the Blend tool's
  paint-mask option — canonical 0..100, default 100 (ON = ignore the
  paint mask).** Engine `Params.blendIgnoreMask` 0..1 (default 1) via
  `toEngineParams` (absent/non-finite → default 100 → 1; numeric key,
  absent = ON). The `uBlendIgnoreMask` uniform (1 = ignore) is declared
  in the three gather-consumer shaders (`bristleDepositFS`,
  `bristleCoverFS`, `bristleCoverLayerFS` — NOT the carrier) and bound in
  `bindGather` beside `uBlend` from `this.params.blendIgnoreMask`; the
  gate condition is `if (uBlend > 0.5 && uBlendIgnoreMask < 0.5) a *=
  smoothstep(0.55, 0.85, clamp(texture(uSnapB, vUv).a / uBodyFloor, 0.0,
  1.0));` — ON skips the gate (the carried canvas colour deposits onto
  blank pixels through the same convex lerp; blank far from paint stays
  blank because the carried colour is 0 there), OFF runs the gate (the
  261226-qeu masked law, byte-identical). The Blend context Paint tab
  renders the "Ignore paint mask" switch row beside Blend strength /
  Dilution (fixed, blender-only; the top bar keeps its three rows); the
  option is recorded per stroke (medium records carry 100;
  `AQUARELLE_GLOBAL_KEYS` + defaults 100). Blend context (quick 261226-qeu-02): top bar `Brush size`
  / `Blend strength` / `Dilution`; Paint tab = Tool dropdown, the Brush
  response dropdown (the Medium family — `brushGroupsForTool('blender')`
  returns the non-watercolor groups, `responseVisible` includes
  `'blender'`, a pick through `selectAquarelleTip` / `pickAquarelleBrush`
  keeps the Blend tool selected), the compact tip picker, `Brush size`,
  `Blend strength`, `Dilution`, the `Ignore paint mask` switch and the
  Relief group rows (`Emboss`,
  `Edge thickness`, `Pressure thickness` — the Medium's own keys);
  hidden: `Pigment` (`load`), `Blend` (`pickup`), `Refill`, `Viscosity`,
  drying/noise/fibers/watercolor rows, the fixed Opacity / Grain rows, the
  `Tip spacing mode` switch. The o78 machinery is DELETED outright — the
  old blender law module, its five programs, the snapshot target and the
  footprint binder are gone (clean break, no back-compat); the Engine
  `case 'blender'` draws nothing of its own. **Photo-base pickup (quick
  261227-e2b): a photo placement is the Blend's pickup canvas.** On a
  photo frame the underlay base converts even though the layer binds it
  with `basePickup = false`; `basePickupActive()` = underlayBase exists
  AND (underlayPickup OR the active dab is the pigment-free Blend,
  `dabBlend`), so the Blend dab alone picks the photo's colours up (the
  convex lerp re-deposits them locally with the brush tip and relief)
  while a pigment-bearing Medium on a photo frame stays on 261220-f3y (no
  photo pickup); `photoBaseBound()` (underlayTex + underlayBase +
  underlayPickup === false) widens the Blend start guard so a Blend runs
  on an untouched photo base; Ignore paint mask OFF counts the photo base
  as the mask through the `uPhotoBase`-weighted blank-paper gate union
  (`cs + ba*(1-cs)`) in the 18 gate-bearing base consumers (the smear
  union gate and the cover target stay the unweighted h8y union); the bake
  binds the app-supplied `photoBaseRaster` at the placement's script
  position through the adapter `setUnderlay(raster, false)` seam
  (cumulative active placements, cleared at start and after an ON
  resetSheet replay, Blend-before-placement never picks it up, missing
  seam fails closed) — live = committed. Probe
  `probe/medium-engine --scenario photo-blend`
  (`baselines/photo-blend.json`): `blendOverPhoto` (live = bake digest,
  red band stays red, blue band turns blue-dominant, far-blank zero),
  `pigmentControl` (digest + fields equal with/without the photo),
  `beforePlacement` (photoBaseRaster spy never called, digest equals the
  blank bake). Probe
  `probe/medium-engine --scenario blender`
  (`BLENDER_SCENE_BRUSH` `bristle-round`, baseline `baselines/blender.json`,
  constants echo `{ diluteSpread: 0.5 }`) — 8 rows: `blankInert`
  (blendStrength-0 control digest equality), `borderBlend` (red|blue
  border mixes — overlap gain, mixed-texel census gain, bounded colour:
  post magnitude ≤ pre max, no darkening, band interiors keep their
  colour within relative tolerance, radius ratio = `blendSpread(0.5)`
  1.25), `gatherStructure` (per-column variance, lane contrast, high-pass
  RMS and structure ratio vs an isotropic blur — gather lanes are
  present, not a blur), `reliefDeposit` (thickness rise + edge-thickness
  ridge contrast, same texels), `coupled` (colour and relief share the
  gather coverage), `maskIgnore` (the ON/OFF paired-arm evidence: ON arm
  omits the key — carried colour rises on the blank band past the bar;
  OFF arm `blendIgnoreMask: 0` keeps it blank; a far-blank rect stays
  zero; the legacy rows pin `blendIgnoreMask: 0` — the 261226-qeu masked
  evidence), `replay` (digest equality), `screen` (live digest
  evidence). **Photo reveal mode (quick 261227-qi8; photo print 261228-fmr):**
  the session signal `aquarellePhotoRevealEnabled` (beside
  `aquarelleAutoColorEnabled` in `view/aquarelleAutoColor.ts`; default OFF,
  never persisted) cycled by bare R (`cycleColorMode` in
  `physicsPaintStudioKeyboard.ts`, wired to `cycleAquarelleColorMode`:
  normal colour → Auto-color → photo reveal → Photo spray → normal —
  261230-7c0 UAT round 1; quick 261230-llr restores the FOUR modes — the Dab
  brush is an independent Paint-tab toggle, not a colour mode).
  While ON and the active tool is not lift, `aquarelleStrokeTool()` returns
  `'photoPrint'` and `aquarelleStrokeParams()` returns the live
  `aquarelleParams.value` bag unchanged; the engine `case 'photoPrint'`
  deposits the frame's photo-base pixel (the `setPhotoBase` raster,
  `uPrintA`/`uPrintB`) through the shipped Medium tip shape, pressure dynamics
  and relief with the authored pen-pressure print alpha —
  `printPress(p) = clamp01(p / PRINT_PRESS_FULL)^PRINT_PRESS_POW`
  (`PRINT_PRESS_FULL = 0.8`, `PRINT_PRESS_POW = 2`, the `ridgePress`
  precedent in `toothGate.ts`; the TS twin and the GLSL const in
  `BRISTLE_PRINT_UNIFORMS` share the constant via `glslFloat`) read from the
  AUTHORED stroke pressure through the `uEdgePress` uniform (the print
  gather/consumer bases carry `uEdgePress`; the gather's contact `uPressure`
  is pinned at 1 by `pressureLink 0` and is NOT the print weight),
  continuous and monotone: light press faint/translucent (0.4 → 0.25,
  0.2 → 0.0625), repeated passes accumulate toward opaque, a firm press
  ≥ 0.8 — and mouse/touch simPressure 0.9..1 — reaches full 100 %, zero
  pressure nothing (non-finite → 0); replay is
  carried by the recorded `AquarellePoint.p` (AQTL v15 then, v16 now) — no photo
  pixel, no placement or a non-surface / non-watercolor response deposits
  nothing (artist ruling — no Blend fallback). The photo base is the document
  `photoReference` track first: `resolvePhotoReferencePlacementAt(layerId,
  frame, projectWidth)` yields one `AquarellePhotoSourcePlacement` via
  `photoReferencePlacement(track, verdict.ref, projectWidth)` in
  `view/aquarellePhotoSource.ts` (`getReferenceSourceFrameVerdict`; the
  Visibility switch never gates the source); recorded placements are the
  fallback when the reference is gone; the live `syncPhotoBase` key carries
  `efxPaintVersion` so reference edits rebind, and every bake path binds the
  same base through the `photoBaseReference` bake option (`(frame) =>
  placement | null`; signature-compared re-bind via
  `photoSourcePlacementSignature`, never a synthetic photo event). The
  recorded tool `'photoPrint'` (AQTL v15 tool code 5, payload codec + Roto
  schema fail-closed) replays identically: the bake binds `photoBaseRaster`
  through `setPhotoBase` beside `setUnderlay(raster, false)` at each stroke's
  cumulative `photoBaseBeforeStroke` snapshot; live
  `AquarelleCanvasLayer.syncPhotoBase` is record-gated — reveal ON or the
  frame's recorded photoPrint strokes — resolves the reference first for both
  gates and falls back to the cumulative payload-order placements
  `getRecordedAquarellePhotoEvents` /
  `getAquarellePhotoEventsBefore`, never the committed underlay. **On the
  stroke layer (quick 261228-moi):** `layerStrokeActive` admits `'photoPrint'`
  beside `'brush' | 'blender'` under the shipped gate, so the Opacity
  parameter (`edgeFade`, shown inverted) and Edge blur govern the reveal; the
  print dab lands on the layer and the merge caps it at `aEff = A·cover_L`
  (A = 1 − edgeFade) — a strong-pressure pass tops out at the Opacity value,
  Opacity 100 + edgeBlur 0 + motion off opens no layer (direct path
  byte-identical); the layer fallback marker arm uses the honest
  `bristleMarkerPrint*` variants (derived from `bristleMarkerFS` with the
  print gather; `printGatherProgram`'s union/records/literals and
  `gatherProgram`'s print branch include `'bristleMarker'`). **Watercolor
  reveal (quick 261228-moi + 261228-obg):** the guard admits
  `brushGroupOf(this.brush) === 'watercolor'` (the 11 watercolor presets;
  Pen 1B still excluded) beside the 8 surface responses. Body 0 is the
  **source-over** photo deposit `photoInk` (dispatched in `eachDab` ahead of
  `brushInk`, after the `coverAmount > 0` arm): per-dab alpha
  `a = 1 − exp(−amount·m)` (the wash's own alpha is the image's alpha) —
  attenuate the ink by `(1 − a)` via `bodyCoverFS` (`uShape 1`, `uAmount 1`,
  `uDensity amount`, `ZERO / ONE_MINUS_SRC_COLOR`) then add the photo pair ×
  `a` via `coverDepositPhotoFS` (`uAmount 1`, `uDensity amount`, `ONE / ONE`
  on `this.ink.read`, `uPrintA` / `uPrintB` on units 14/15 sampled at `vUv`
  behind the presence gate `step(1.0 / 255.0, texture(uPrintB, vUv).a)`,
  scatter lane 0); the accumulated alpha `1 − exp(−Σ amount·m)` is bounded at
  1 — repeated passes converge to the photo colour, never black; no
  printPress factor; the additive Body-0 stamp is removed. Body > 0 keeps
  `coverageDeposit` → `coverDepositPhotoFS` unchanged. `drawStamp` no longer
  selects a photo program (the shipped `stampFS` pigment path is
  byte-identical); the wet gate keeps excluding dabPhotoPrint UNLESS the
  watercolor fluid reveal is armed — the NORMAL watercolor photo-print press
  (2026-12-29 orb Cmd inversion: a no-Cmd press on a watercolor photo-print
  stroke latches `photoFluid` — watercolor group only; the Cmd-held press is
  the plain print, photo pixels without watercolor effects; Medium is always
  plain and Medium's Shift stays the `smoothRelief` dig — and the dab pushes
  `brushWet` + `splatVelocity` + the watercolor `reliefDilute` so the sim
  advects and mixes the `photoInk` coefficients; recorded per stroke, AQTL v16
  presence byte after colorStops, scriptBegin 12th arg, onStrokeEnd 3rd arg,
  replay live = bake); the watercolor
  context keeps no Opacity / Edge blur rows. The shipped `stampFS` /
  `coverDepositFS` / `bodyCoverFS` / `coverMaskFS` stay byte-identical; the
  record gate is tool-based (`tool === 'photoPrint'`, never a response id).
  Auto-color exclusivity stays (`setAquarelleAutoColorEnabled(true)` clears
  reveal before its early return; the persisted pref is untouched); the
  four-accordion Auto-color menu (quick 261229-srh; 261230-7c0 moved its
  trigger to the tools-rail FG colour thumb; 261230-llr restores the four
  colour modes):
  Color | Auto color | Photo reveal | Photo spray,
  `aria-expanded`, `data-open`; opening an accordion
  activates its mode, clicking the open accordion collapses it through the
  transient `aquarelleAutoColorAccordionCollapsed`; the Color accordion hosts
  `MiniColorPickerBody`; all SliderSteppers `studioBar`; the old 261228-moi
  mode switch is gone; the menu wrapper `view/PhysicsPaintAutoColorMenu.tsx`
  mounts inside the FG thumb host (`.physics-paint-auto-color-menu`, 288 px,
  positioning only — the card is the single background) and returns null
  while closed; the shared panels module
  `view/PhysicsPaintAutoColorPanels.tsx` (`AutoColorPanel`,
  `PhotoRevealPanel`, `PhotoSprayPanel`,
  `activateAutoColorMode`, `autoColorSprayDisabled`,
  `AUTO_COLOR_SUB_TAB_LABELS`) feeds both the menu
  accordions and the sidebar Color-tab sub-tab variant
  `view/RightPanelColorModesTab.tsx` (text-only `Color modes` tablist
  wearing the sidebar tab chrome — `.physics-paint-options-tabs` +
  `.physics-paint-color-mode-tabs`, `.physics-paint-options-tab` +
  `.physics-paint-color-mode-tab`, strip 18 px / tab 20 px tall (round 7);
  261230-7c0 UAT round 1: Solid
  color | Auto color | Photo reveal | Photo spray, the top-pane tab strip's
  top-rule is `flex: 1 1 auto` so long labels keep their padding; round 2:
  no sub-tab glyphs — the mode glyph lives in the parent top-pane Color tab
  beside its label, and the tab chrome external borders read muted white
  #b0b0b0 for every tab group EXCEPT the sub-tab variant (keeps #696d72) —
  round 4 removed the orange tab hover; round 5: the sub-tab variant drops
  its per-tab border box (flat text labels, selected label orange #f5a623);
  round 6: sub-tab row packed to the top — 5 px top, no strip hairline,
  10 px under the row;
  `data-color-mode`; the active sub-tab follows
  `aquarelleAccordionIdForColorMode(aquarelleColorMode())`; clicking an
  inactive sub-tab activates its mode, an active click is a no-op, no
  collapse; the top-pane Color label + its leading mode glyph follow the
  active sub-tab — Solid
  color / Auto color / Photo reveal / Photo spray; the Photo spray sub-tab
  wears `autoColorSprayDisabled`); the canvas right toolbar's palette icon is
  gone. The rail `ForegroundBackgroundSwatch` FG thumb is both the colour
  square and the menu trigger (`data-auto-color-trigger`,
  `aria-haspopup="menu"`, `data-color-source` `manual | canvas | photo |
  reveal | spray`; shows `ImagePlus` sky in reveal, `SprayCan` violet in
  Photo spray and `Image` orange for the
  Auto-color canvas/photo sources;
  precedence reveal > spray > auto > manual; the BG square keeps its
  `MiniColorPickerPopover`). The hold-to-peek overlay
  shows the document photo reference first then the recorded placements
  cumulatively (documented in `Skill("efx-paint-photo-placement")`). Mode OFF
  is byte-identical; the photo-blend / blender probe baselines are unchanged.

  **Dab brush — the independent Paint-tab toggle (quick 261230-llr; the
  261230-jsj fifth colour mode was rejected by the artist's live UAT):**
  `aquarelleDabBrushEnabled` / `setAquarelleDabBrushEnabled` in
  `view/aquarelleAutoColor.ts` — plain compare-then-write on its own signal,
  session-only, NEVER persisted, NOT a colour mode and not cycled; nothing
  clears it (the four colour modes are restored). The Paint-tab "Dab brush"
  group (`view/AquarelleGlobalsPanel.tsx`, `aquarelle-param-group-dabBrush`)
  hosts one `GlobalSwitch` (`aquarelle-dab-brush-toggle`, role="switch") + five
  `GlobalSlider` rows bound to the shared `aquarellePhotoTips` state (Dabs
  2..8, Spread, Size jitter, Rotation jitter, Opacity jitter), disabled while
  OFF, hidden on Lift / non-dab responses. Gate (snapshot + live + press):
  toggle ON in `normal` or `auto` colour mode + non-Lift +
  `isDabBrushResponseId(brushId, tool)` — the 8 Medium surface responses on
  the Medium tool, the 11 watercolor responses (`WATERCOLOR_RESPONSE_IDS`) on
  the Watercolor tool. It is the Photo spray projected multi-tip `photoTips`
  bag drawn in the NORMAL palette colour: NO photo requirement
  (`aquarellePhotoTipsAvailable` never consulted), NO tip colour source (every
  tip keeps the stroke's base pigment). The engine's Cmd-print
  pointerdown gate reads the spray-only marker `photoSprayArmed`
  (`setPhotoSprayArmed`, fail-closed, armed by the layer in `applyLiveConfig`
  only on spray + availability + surface) — a dab stroke never becomes a
  photo print; the oil-large default dab image stays surface-only; the
  non-bristle (watercolor) arm scales each tip's deposit by
  `depositScale = 1 − opacityJitter·opU` (`tipAmount` / `tipCoverDensity`)
  while the bristle law stays byte-identical. The dab stroke records the bag
  + `tipColors` = the base colour repeated (record option (a): the press seam
  pushes `pushAquarellePhotoTipSource(() => null)`; the layer wrapper's
  null-sample fallback records `strokeBaseColor`; zero codec / Roto / AQTL
  change; live = replay). Details: `Skill("efx-paint-solid-bristle")`
  `references/photo-tips.md`.

## Paint skill family — load the focused skill(s) for the surface you touch

| Skill | Load it for |
| --- | --- |
| `efx-paint-edge-layer` | Global Opacity (`edgeFade`, shown inverted 100 = opaque), the transient stroke layer and its coefficient-space commit, Edge blur, Feather noise / Feather falloff, the neutral/extended gather permutation, and the photo-print photo opacity = brush-opacity law (`photoPrintBasePlacements`, `uPrintOpacity` in `PRINT_ALPHA`, `photoBaseOpacity` / `setPhotoBase(source, opacity)`, bake `photoBaseOpacity`) |
| `efx-paint-fibers` | The Fibers section (Fiber warp / line / cells / value) and the drawn bristle trellis: lane scales the film + scattering S, never the cover |
| `efx-paint-emboss-light` | `LightSettings`, the relief/thickness map, the one-source emboss shading with the view-fixed Blinn sheen, exact neutral identities, the Emboss 0..5 row |
| `efx-paint-solid-bristle` | Solid Bristle (`bristle-solid`), Solid paint (`bristle-solid-paint`) and the eight shared surface responses, the Pen 1B exception, bundled study tips, the stroke-anchored tip sampler (Tip blur / Sampling / Motion blur), the tip spacing law (quick 261213-tpo UAT-approved: Projection / Brush / Spray — one whole-tip impression per N document px, per-response mode memory, recorded u16 `tipOffset`), the stable stroke heading law (`tipHeading.ts` — slow-draw tip rotation, the cursor ring reads the same law), the surface marker law, `SolidTuning` and the Pressure size dynamic-size pressure law, the corner tip law (span foreshorten in both surface arms, live-only look-ahead hold, corner commit + queue-position miter, corner tip noise fade — zero added draw latency), and the bristle stroke end-cap law (pen-lift collapse tail held below `BRISTLE_END_CAP_FULL_FRAC` 0.9 × body radius, completed at the anchor pressure / body width and closed by the shipped `uEndCap` cap; `BRISTLE_END_CAP_TAIL_MAX` 96 budget) |
| `efx-paint-parity-cache` | Live = committed parity, the bake/replay arbiter, per-stroke seeds, KEY = CACHE, the sheet cache, the capture merge, re-render adoption, first-paint pickup and cache cost |
| `efx-paint-photo-placement` | Photo placement as a script event: `AquarellePhotoEvent` (incl. `blendMode`, `reliefDepth`, the colour grade), Reference Paint, the bake photo compositor (the engine's dab law from `captureCoverageFrame` / `combinePhotoByCoveragePixels`), the stamp grade + fold hooks, the commit law (plain `coverage-composite`), designation, wireframe placeholder, list/modal rows, delete + raster |
| `efx-paint-decal-relief` | Phase 67 decal relief: Relief depth (Height-map deposit into the R16F thickness field), decal normal-detail target (`depositDecalNormal`, `DECAL_NORMAL_GAIN`, `DECAL_SHADE_GAIN`), AO (`DECAL_STAMP_AO`), the linear-light shade fold (`captureReliefShadeFrame` mode 5, `shadeStampBytes`, `DECAL_STAMP_LIGHT`/`DECAL_STAMP_SATURATION`), the shared thickness-gated display tooth law (`toothVisibility`, `TOOTH_BURIAL_THICKNESS` 0.008; interpolated only in `displaySource` via `toothHelpers` / `reliefTooth`), the relief grain leveling laws (quick 261222-fhh: Law 1 burial — `MEDIUM_BURIAL_THICKNESS` per-response table + `burialThickFor`, RGBA16F marker B lane, `visRelief` / `visColorFn` / `paintedWeight`, `SOLID_HEIGHT` burial under ONE `uBurialOn` gate; Law 2 equalization — `evalBase`, `LEVEL_BASE` 0.85 / `REPLACE_KEEP_BASE` 0.92, `levelRadiusPx` frozen per stroke, `uLevelActive` in `strokeLayerReliefFS`, `liveReliefEq` on unit 7, `bristleReliefUnifiedFS` + `unifiedFBO`), the thickness pressure taper (quick 261222-sdc: `reliefTaper`, `RELIEF_TAPER_LOW` 0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI` 0.60 / `RELIEF_TAPER_HIGH`, `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)`, `buryFromPress` through `uReliefPressure` — `buryPress` / `buryGain` / `buryFromPress`, `interiorMask` outside), the pressure-thickness gain (quick 261225-gdd: `reliefPressure` 0..100 canonical key, Paint tab Relief group `Pressure thickness` row after Edge thickness, 8 Medium surface presets + Pen 1B default 50, `thicknessGain` + `RELIEF_PRESSURE_DEFAULT` 0.5, `uReliefPressure` declared once in `SOLID_GATHER_UNIFORMS` + `bindGather` bind), the UAT round-1 Studio-screen display law (`uPaperFond`, `fondComp`, `paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned`), the Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab Relief row artist UAT revision 2026-12-23; ridge exemption quick 261225-gdd: `reliefEdge` 0..100 canonical key, Paint tab Relief group `Edge thickness` row beside Emboss, 8 Medium surface presets `reliefEdge: 20` / Pen 1B 0, `RIDGE_GLSL` `ridgeEdge` + `ridgePress`, `RIDGE_GAIN` 128.0 / `RIDGE_WIDTH` 0.18 / `TILT_ASYMMETRY` 0.8 / `TILT_THRESHOLD_DEG` 12 / `TILT_MAG_REFERENCE` 60 / `RIDGE_PRESS_POW` 2 / `RIDGE_BASE_SPLIT` 0.25, `edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e`, `uReliefEdge` / `uEdgePress` / `uTiltAcross` / `uRidgeAmount`, `ridgePress` / `ridgeBasePress` / `tiltMagnitude` / `tiltAcross`, probe row 11 `edge-ridge` pressureSplit + interiorSplit arms), the water dilution law (quick 261223-nih: `dilute = clamp(RELIEF_DILUTE_GAIN 0.25 * wetAmount, 0, RELIEF_DILUTE_MAX 0.5)`, `reliefDilute`, `relief ← relief * (1 − dilute * m(x))` via `drawRelief` under ZERO / ONE_MINUS_SRC_COLOR after `brushWet` inside the same stamp rect, `drawRelief` / `reliefErode` trailing `round` arg default 0, gate Water tool + `brushGroupOf(b) === 'watercolor'`, 8 Medium + Pen 1B group `'acrylic'` unaffected, undo rides `brushWet`'s touch rect, layer path not involved, replay/live parity via `eachDab`, probe row 12 `water-dilute`), the tooth-burial v3 probe gate (rows 1-12: row 8 `corrScreenPaperLuma` diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`), relief erosion (`reliefDig`), the ghost relief preview, and the 16-texture-unit display budget |
| `efx-paint-auto-color` | Auto-color: press-time 2/4/16 px grid sample, Canvas vs Photo source, the painted-placement composite law, the document photo colour-reference sampler (`createPhotoPickSampler`, graded), the per-key designation chain (`DOCUMENT_PHOTO_DESIGNATION`) |
| `efx-paint-editor-composite` | Cache → editor/export: `getFlattenedFrame` → `compositeFrame`, transmittance → pigment alpha (`rasterAlpha.ts`), the paper pass gate, the fond multiply, the one flattened record (monitor / preview / export) |

## Core seams

| Concern | File |
| --- | --- |
| Dab/deposit laws, coverage, exports | `packages/efx-watercolor/src/playground/Engine.ts`, `shaders.ts` |
| Display modes 2/4, underlay branch | `shaders.ts` (`displayFS`), `Engine.drawDisplay`/`render` |
| Medium records / the Body cliff | `playground/mediums.ts`, `mediums.test.ts`, probe `probe/chalk-deposit` |

## Debugging discipline (this is the part that matters)

Before changing any compositing law:

1. **Read the engine, not the comments.** The truth is in
   `Engine.bristleInk`, `Engine.coverageDeposit`, `Engine.coverPass` and
   `shaders.ts` (`bristleDepositFS`, `bristleCoverFS`, `coverDepositFS`,
   `coverMaskFS`, `displayFS`). Comments and test pins describe whatever law
   was written when they were edited.
2. **Reproduce the re-bake through the real engine** with the probe harness
   (`packages/efx-watercolor/probe/port-comparison`: `live-pickup-*`,
   `bake-pickup-*`, the D-G touch proof; `probe/pickup-collapse`: `app-live`
   / `app-bake` / `app-seedcost`; `probe/chalk-deposit` for a blank or faint
   deposit). The repro is the acceptance target — not a screenshot
   description, not display math.
3. **Change ONE law, compare pixels again.** A law change that cannot be shown
   in the probe (or in a live UAT row naming the exact surface) is not
   verified. Source-pin/unit tests only pin the law you just wrote.
4. **Name the surface** in every handover: live during stroke, after settle,
   after move/re-bake. They must agree.
5. **First-paint parity bugs: check the SHEET, not the underlay.** Ask whether
   the key's sheet was restored this session (`aquarelleSheetSeeded`) or is
   blank over the cached image, and whether a re-render adopted its bake sheet
   (`adoptSheet`). A display-raster tap cannot reproduce the bake's pickup —
   the base must live in the sheet. NEVER "fix" the gap with a stroke replay:
   the artist's law is then violated.
6. **A blank or near-blank stroke: bisect the medium record before the brush.**
   Paint the response through `probe/chalk-deposit` with the record's own
   params, then with one key reverted at a time. The 2026-11-21 chalk blank
   was Body 25 on the Chalk record, not a brush or shader defect.
7. **Dark holes on a Reference Paint photo: the coverage-composite zero
   floor, not pickup.** When acrylic "refuses to paint" only over the photo's
   dark areas (leaf-shaped holes), the cause is `pow(0, 1 - cover)` on the
   photo's exact-zero pixels — never the h8y pickup gate (that only darkens
   the carried colour). Reproduce through the REAL `displayFS` in the
   headless harness (render the engine canvas, `readPixels`): a JS
   `t_base^(1 - cover)` twin masks the bug because `Math.pow(0, 0) = 1` while
   GLSL `pow(0.0, 0.0)` is undefined. Fix = the base floor above; verify all
   three sites (display, commit merge, photo bake) — live, committed and
   re-render must agree.
8. **Paper tooth reads uniform or survives on thick paint: the gate quantity
   is thickness, never coverage.** The tooth is display-time only
   (`reliefTooth` / `toothVisibility`): never bake it into a deposit
   (`reliefFS` / `decalReliefFS` stay pure) and never add a thickness floor
   (`bodyGrain` was removed; 261220-gs6). Thin paint keeps the full paper
   tooth; thickness ≥ `TOOTH_BURIAL_THICKNESS` (0.008) carries none. Load
   `Skill("efx-paint-decal-relief")` for the constants and probes.

Never: start the dev server (the artist runs it), run vitest in watch mode,
push, replay committed strokes into the live engine, or touch the store's
paint paths to "make the test pass".

## Common gates (every paint change)

- `pnpm --dir packages/efx-watercolor exec vitest run` (never watch)
- `pnpm --dir app exec vitest run`
- `pnpm --dir app exec tsc --noEmit`
- chalk/dry deposit: `node probe/chalk-deposit/run.mjs` — every presets
  response must report painted texels > 0 on its own medium record
- any display shader sampler change: the `decalNormal.test.ts` budget pin
  (every display variant ≤ 16 texture units — `MAX_TEXTURE_IMAGE_UNITS`;
  a 17th sampler fails the GL LINK inside `drawDisplay` and kills the live
  render — `Skill("efx-paint-decal-relief")`)
- a probe scene for the touched surface through the real engine
- a live UAT row naming the exact surface (live / committed / re-render)

The focused skills carry their surface-specific gates.
