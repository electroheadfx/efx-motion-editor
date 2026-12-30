# Dynamic Pressure size law (solidPressureRadius)

The artist's 2026-12-09 decision (quick 261209-ndg, second design) adds a REAL
dynamic size on top: the Render tab's **Pressure size** row (0..500 px,
default 50) GROWS the footprint with real pen pressure —
`solidPressureRadius(brushId, amount, pressure, docHeight) = (amount/2) ·
clamp01(pressure) / docHeight` — so at full pressure the painted diameter is
the Size-set base + `amount` px (10 px base + 50 → 60 px), linearly below
it; a mouse/trackpad (no pen pressure) adds exactly 0 and paints the base.
The engine adds it LAST into `brushRadius` from the sample's REAL pressure
(never the simulated speed pressure — the Stroke carries `sizePr` from raw
sample `p >= 0`); the app cursor ring reads the SAME package export
(`aquarelleFootprintFor`) and the stroke band (`paintRadiusDocFor`) follows
too. The px scale is the host-fed working height (`Engine.setWorkingHeight` —
the live layer feeds `aquarelleWorkingHeight`, the bake adapter feeds its
document height, so live = committed). The downward taper and the saturated
0..100/0..400 variants were rejected live — low pressure must never paint
below the Size-set base. Artist UAT APPROVED 2026-12-09. Never add another
pressure term to the concentration or the film without an artist decision.

**Quick 261221-kwj (artist ruling 2026-12-21): Pressure size serves the eight
Medium surface responses.** The `solidPressureRadius` gate is the
surface-bristle set `SURFACE_BRISTLE_RESPONSE_IDS` (declared and exported in
the leaf `bristles.ts`, the source of truth): bristle-round (Gouache),
bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk,
bristle-fiber-soft, bristle-solid, bristle-solid-paint — the same eight the
shared engine routes. quick 261224-j3y (artist ruling 2026-12-24): the base of
all eight surface responses is pressure-invariant — `pressureTaperFactor`
(bristles.ts, exported at the package root) returns 1, so the base is the
full-pressure `size[1]` and the px addition is the ONLY pressure-size term:
`diameter(p) = brushPx + maxPx·p` (Brush size 10 + Max size 300 → 10 px at
touch-down, 40 px at p = 0.1, 130 px at p = 0.4, 310 px at full pressure) and
**Max size 0 paints exactly the Brush size at every pressure**. The three
mirrors call the ONE helper — `Engine.brushRadius`,
`aquarelleFootprint.ts`'s `brushRadius` and `aquarelleStrokeBand.ts`'s
`paintRadiusDocFor` — so the cursor ring, the stamped area and the stroke band
cannot drift. `'pen'` (Pen 1B), the watercolor responses (`'round'`,
`'detail'`, `'flat'`…) and unknown ids keep the preset
`BrushPreset.pressureSize` exponent taper (`clamp01(pressure)^pressureSize`,
non-finite pressure as 0) and return exactly 0 from `solidPressureRadius`; a
pressure-less pointer adds 0 everywhere. The per-stroke
`solidPressureSize` record gate (app `snapshotAquarelleRecord`) and attach
gate (`resolveStrokeBrush`) use `isSurfaceBristleResponseId` /
`isSurfaceBristleResponse(base)` — the same 8, never under Lift;
`isSolidResponseId` is retired. `SOLID_RESPONSE_IDS` (2 ids) is untouched and
stays the Solid film family gate only (`solidFilm` / `solidDig` in
Engine.ts) — it no longer gates Pressure size. `SOLID_PRESSURE_SIZE` 50 now
applies to all 8 (UAT approved 2026-12-21: the default-50 impact on every
Medium pen stroke was approved live); old recordings without the per-stroke
key fall back to the
document value (`??` law). `Engine.brushRadius` reads unchanged:
`solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize,
this.stroke?.sizePr ?? 0, workingHeight)`.

**Quick 261221-lqu (direct-drag revision, artist ruling 2026-12-21; UAT
APPROVED 2026-12-21): the dual-band top-bar Brush size control.** On the eight Medium
surface responses (`SURFACE_BRISTLE_RESPONSE_IDS` — bristle-round/Gouache,
bristle-acrylic, bristle-impasto-soft, bristle-impasto-hard, bristle-chalk,
bristle-fiber-soft, bristle-solid, bristle-solid-paint; exported at the
package root; Pen 1B and Watercolor keep the plain 1..512 px Brush size
control) the Studio top-bar `physics-brush-size` SliderStepper blends Brush
size and Max size into ONE control on ONE **512 px track** (`trackMax =
primaryMax`, quick 261224-j3y — was 512 + 500 = 1012 px): the
blue thumb (`#3289cc`) is Brush size px (1..512), the yellow thumb (`#fbbf24`)
the **Max size** reach — drawn at (Brush size + Max size)/512 and capped at
the track end: when the sum exceeds 512 the yellow thumb stays PINNED at the
track end while the blue thumb still reaches its own 512 max, and both thumbs
merge at 512 when the sum reaches the end; Max size 0 hides the yellow thumb
and ends the fill at the blue thumb. Two readouts ride the label row
(`Brush size` + `Max size` — the visible label renamed from "Pressure size" by
quick 261224-j3y), both always visible, and each thumb and
each readout edits its OWN band directly (`sliderDualBandGrab` hit-tests the
grabbed thumb; Max size 0 = coincident thumbs, pointer side decides):
Brush size → `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` +
`commitAquarelleSelectionParam('size', …)`; Max size →
`SolidTuning.pressureSize` via `onSolidTuningChange` / `onSolidTuningCommit`
(the Solid tuning writer pair). Pointer mapping runs on the 512 grid
(`sliderDualBandPointerValue`). Clicking a thumb or focusing a readout
ACTIVATES that band (the thumb wears a white ring, the readout a
band-coloured border) — the ± steppers step the active band;
`aquarelleBrushSizeBand` is `'size' | 'pressure'`, session-only, never
recorded. One gesture = one value = one store = one undo entry per gesture
per store. The Render tab's own `Pressure size` row was MOVED into this
control (removed from `RightPanelLightTab.tsx`; same document field, same
writer). Pure band math lives in
`app/src/components/shared/sliderStepperBands.ts` (`sliderDualBandLayout`,
`sliderDualBandGrab`, `sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`).
Studio restyle: dark rounded track `#222222`, muted fill `#526571`, thumbs
`#3289cc` / `#fbbf24`; the cursor ring and painted footprint already grow with
real pen pressure (the law above) — no change.

**Quick 261224-j3y (artist ruling 2026-12-24; UAT rows PENDING):** four linked
fixes on the eight Medium surface responses: (1) linear size law
`diameter(p) = brushPx + maxPx·p` (Brush size 10 + Max size 300 → 10 / 40 /
130 / 310 px at p = 0 / 0.1 / 0.4 / 1); (2) Max size 0 = exactly the Brush
size at every pressure (the doubled-variation bug: the six non-solid surface
responses used to taper the base with `Math.pow(pr, pressureSize)` while the
px addition stacked); (3) the visible label reads **"Max size"** (readout
label, active-band aria-label, and the dead Medium settings label — the blue
band stays "Brush size"; field names `pressureSize` / `solidPressureSize`
untouched); (4) the dual-band slider on ONE 512 px track (pinned yellow thumb,
merged at 512). Pins: `bristles.test.ts` (pressureTaperFactor surface 1 /
non-surface exponent taper), `solidPressureSize.test.ts` (root re-export,
engine call-site, Max size 0 constancy all 8, linear law, exact projection
delta 200·(1−0.2)/(2·DH) = 0.074074), `solidTuning.test.ts` (Gouache
pressure-invariant base + px addition), `engineTraceSpacing.test.ts` (Size 1
Bristle Round 1.8066 px at widthFactor 1 / floored 0.9033 px at 0.5 with
amountScale 1.10706), `aquarelleFootprint.test.ts` +
`aquarelleStrokeBand.test.ts` (constancy, linear law, three-mirror agreement
at 12 decimals), `sliderStepperBands.test.ts` + `SliderStepper.test.tsx`
(512-grid layout/pinned/merged/pointer/grab + pinned render/drag and merged
render), `PhysicsPaintTopBar.test.ts` ('Max size' assertions + positive source
pins).

**Quick 261230-fum (artist request 2026-12-30; live UAT rows PENDING): the
double cursor preview.** In the dual-band Brush context (active tool `brush` +
a Medium surface response tip — the `PhysicsPaintTopBar` `surfaceBrushContext`
gate) `AquarelleBrushCursor` (`AquarelleCanvasLayer.tsx`) draws a SECOND
concentric ring in 30% gray (`#4d4d4d`, module literal
`CURSOR_PRESSURE_RING_STROKE`, 1 px, no under-stroke) BEHIND the white ring:
the full-pressure reach — the same footprint input at `pressure: 1,
sizePressure: 1`, i.e. diameter = Brush size + Max size at the working height.
Pure helper `aquarellePressureRingFor(input, current)` in
`aquarelleFootprint.ts`: null outside the dual-band context
(blender/water/watercolor/lift, watercolor responses, Pen 1B), null when the
reach cannot grow (Max size 0, docHeight 0 → growth 0), null when the rings
coincide (pen at full pressure); otherwise the `aquarelleFootprintFor` result
(same aspect/angle/rounded — one law, no drift). The white ring stays the live
footprint (Brush size base on hover; grows with real pen pressure while
pressed); only the white ring feeds the heading gate (`cursorHeadingRadiusDoc`).
The gray ring is the private `AquarellePressureRing` component in
`AquarelleCanvasLayer.tsx` (own absolute div, same centre/angle, z 50,
DOM-before the white ring), rendered in the normal branch and around the
crosshair fallback (a < 8 px white ring with a ≥ 8 px reach shows the crosshair
inside the gray ring; the ring itself is skipped under the 8 px long-axis
floor). Pins: `aquarelleFootprint.test.ts` (describe `quick 261230-fum
pressure-size preview ring (double cursor)`) and `aquarelleLayerContract.test.ts`
(CURSOR it).
