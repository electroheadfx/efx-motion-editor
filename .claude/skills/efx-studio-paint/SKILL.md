---
name: efx-studio-paint
description: EFX Motion Studio paint engine — entry point and router for every paint/compositing change (Physic Paint, Studio watercolor washes, acrylic bristle media). Owns the one dab law (pigment replacement with coverage, the Body cliff) and routes to the focused paint skills: efx-paint-edge-layer (Opacity / Edge blur / Feather noise / stroke layer), efx-paint-fibers, efx-paint-emboss-light (emboss, light, relief, Replace), efx-paint-solid-bristle (Medium response, tips, SolidTuning, Pressure size), efx-paint-parity-cache (live = committed, bake, KEY = CACHE, capture merge), efx-paint-photo-placement, efx-paint-decal-relief (decal relief, tooth gate, relief grain leveling, pressure taper, pressure-thickness gain, paper emboss, edge-thickness ridge, water dilution, uPaperFond), efx-paint-auto-color, efx-paint-editor-composite (cache → editor flatten, paper pass, fond multiply). Keywords: paint, Studio, Physic Paint, watercolor, acrylic, bristle, compositing, relief depth, decal relief, paper tooth, paper grain, relief grain leveling, MEDIUM_BURIAL_THICKNESS, evalBase, reliefTaper, reliefPressure, thicknessGain, uReliefPressure, reliefEdge, uRidgeAmount, edge ridge, RIDGE_GLSL, RIDGE_GAIN, reliefDilute, uPaperFond, fondComp, live vs committed, capture merge, auto-color, photo placement, stroke end cap, end-cap tail, pen-lift collapse, uEndCap, Blender tool, blendStrength, dilution, blenderLaw, blenderSpread, BLENDER_MIX_RADIUS, BLENDER_MIX_TAPS, uMixRadius, Vogel disk, border blend, in-place mix, BLENDER_DILUTE_SPREAD, uSpread, blenderSnapFS, relief blender. Load FIRST before touching the aquarelle engine (@efxlab/efx-watercolor), its Studio layers, the key/sheet path, the capture merge, brush/mutation recording, medium records, or anything that changes what the paint looks like.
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
- **Blender tool (quick 261225-hvk, Quick Prompt 03; the 261225-mwa
  motion-lag smear law SUPERSEDED by the 2026-12-25 artist ruling, quick
  261225-o78 — the in-place border blend; SPECS/v2.2.1 §4's "Watercolor
  mode — pushes and mixes water + pigment" clause no longer applies to the
  blender) — the rail's seat after Water (shortcut M, `Blend` glyph; the
  rail Pen tool is retired).** A brush-stroke border mixer, colour-medium
  ONLY: each dab snapshots the local sheet over ONE dab stamp rect
  (pigment AND thickness together; `blenderSnap` = ink.read + fixed, relief
  blit into reliefRead), attenuates ink.read / fixed / relief by
  `a = carry × f(vUv)` under ZERO / ONE_MINUS_SRC_COLOR, and re-deposits
  the neighbourhood average `A` of the SAME snapshot scaled by the SAME
  `a = uStrength × f(vUv)` under ONE / ONE — `C' = C(1 − a) + A × a` is a
  convex combination per texel (never darker than the source; blank stays
  blank), `R' = R(1 − a) + RAvg × a` on the same mask, weights and kernel.
  The write is gated ONLY by `f(vUv)` — no offset, no transport, no lag, no
  push. `A` is a Vogel-disk kernel average: `BLENDER_MIX_TAPS` 12 taps,
  golden angle 2.39996323, per-dab phase from the `uPoint` hash idiom
  (`phase = fract(sin(dot(uPoint, vec2(12.9898, 78.233))) * 43758.5453) *
  6.2831853`), `rho = uMixRadius × uRadius × uSpread × sqrt((i + 0.5) /
  N)`, `tuv = vUv + vec2(cos(th) × rho / uAspect, sin(th) × rho)`;
  `uniform float uMixRadius` is bound to `BLENDER_MIX_RADIUS` 0.75 on
  `blenderDepositFS` and `blenderReliefFS` (the attenuation shaders do not
  declare it). One carry for BOTH attenuation and deposit: `carry =
  blenderCarry(blendStrength, dilution, pressure) =
  blenderWeight(blendStrength, pressure) / blenderSpread(dilution)^2`
  (unchanged; dilution 0 is bit-exact `blenderWeight`).
  `blenderSpread(dilution) = 1 + BLENDER_DILUTE_SPREAD ×
  clamp01(dilution)` widens the ONE shared footprint uniformly (1..1.5;
  `uSpread` in the `BLENDER_FOOTPRINT` prelude, `q /= max(spread, 0.001)`
  after the tip aspect, before rotation; the tip mask, rotation, roughness
  and paper grain still govern it; dilution 0 keeps the tip footprint 1:1).
  `BLENDER_STAMP_EXTENT` 3.3 covers the snapshot read reach `spread ×
  (sqrt(2) + BLENDER_MIX_RADIUS) r = 3.25 r` at spread 1.5 (the snapshot
  rect must cover the footprint AND the kernel read reach). No water, no
  wet push, no relief erode — the blender case writes no wet-lane value
  (the retained `touch` awake cue and the settle ticks stay). Canonical
  keys `blendStrength` and `dilution` 0..100 default 50 (Paint tab blender
  context rows `Blend strength` and `Dilution`; top bar right after Brush
  size; the visibility context is those two fixed rows alone — no groups,
  no Grain, no Opacity, no response dropdown, no Save, no Tip spacing row,
  no Render Replace row). `blenderLaw.ts` constants `BLENDER_PRESS_MIN`
  0.35 / `BLENDER_DILUTE_SPREAD` 0.5 / `BLENDER_MIX_RADIUS` 0.75 /
  `BLENDER_MIX_TAPS` 12 / `BLENDER_STAMP_EXTENT` 3.3 — probe-calibrated
  initial values; live UAT steers the feel. Brush-carried: tip mask +
  brush characteristics (SolidTuning Tip blur / Sampling through the
  footprint uniforms `uTipBlur` / `uTipSample`, `bindBlenderFootprint`); no
  Motion-blur arm (that mirror is the surface-bristle stroke-layer pass —
  the blender draws directly). Inert gate: a blank, dry sheet (`!hasPaint
  && wetPeak <= 0`) returns before any touch, snapshot or draw. Undo:
  `touch(spanRect)` + fixed `protectHistory`. Five shaders
  (`blenderSnapFS` / `blenderAttenFS` / `blenderReliefAttenFS` /
  `blenderDepositFS` / `blenderReliefFS`); codec slot 2 is reused (a legacy
  rail-pen snapshot decodes as the blender); probe
  `probe/medium-engine --scenario blender` — 9 rows: `borderBlend` (seam
  overlap gain, keep band, byte-identical control band), `noDarkening`,
  `reliefMix` (peak drop, kept, control zero), `coupled`, `tipFootprint`
  (rim stroke — a core dab is an identity), `wetMix` (mix, no water, no
  push), `replay` + `screen`.

## Paint skill family — load the focused skill(s) for the surface you touch

| Skill | Load it for |
| --- | --- |
| `efx-paint-edge-layer` | Global Opacity (`edgeFade`, shown inverted 100 = opaque), the transient stroke layer and its coefficient-space commit, Edge blur, Feather noise / Feather falloff, the neutral/extended gather permutation |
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
