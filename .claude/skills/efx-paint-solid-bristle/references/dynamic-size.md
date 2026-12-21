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
shared engine routes. For the six non-solid surface responses the px addition
stacks on the preset `BrushPreset.pressureSize` exponent taper — the two laws
combine:
`footprint = (size[0] + (size[1] − size[0])·pr^pressureSize)·speed·sizeMult·0.8
+ (amount·pr)/(2·h)` — and the taper itself is untouched. `'pen'` (Pen 1B),
the watercolor responses (`'round'`, `'detail'`, `'flat'`…) and unknown ids
return exactly 0; a pressure-less pointer adds 0 everywhere. The per-stroke
`solidPressureSize` record gate (app `snapshotAquarelleRecord`) and attach
gate (`resolveStrokeBrush`) use `isSurfaceBristleResponseId` /
`isSurfaceBristleResponse(base)` — the same 8, never under Lift;
`isSolidResponseId` is retired. `SOLID_RESPONSE_IDS` (2 ids) is untouched and
stays the Solid film family gate only (`solidFilm` / `solidDig` in
Engine.ts) — it no longer gates Pressure size. `SOLID_PRESSURE_SIZE` 50 now
applies to all 8 (UAT approved 2026-12-21: the default-50 impact on every
Medium pen stroke was approved live); old recordings without the per-stroke
key fall back to the
document value (`??` law). `Engine.brushRadius` read unchanged:
`solidPressureRadius(b.id, b.solidPressureSize ?? this.solidTuning.pressureSize,
this.stroke?.sizePr ?? 0, workingHeight)`.

**Quick 261221-lqu (UAT pending): the dual-band top-bar Brush size control
(Solid only).** In the Solid response context (`SOLID_RESPONSE_IDS` —
bristle-solid, bristle-solid-paint, exported at the package root; every other
response and Watercolor keep the plain 1..512 px Brush size control) the
Studio top-bar `physics-brush-size` SliderStepper is a dual-band control: blue
`#365ed6` = Brush size px (1..512), orange `#f5a623` = the extra reach at full
pen pressure (Pressure size px, 0..500) drawn from the blue end to
size + pressureSize, both bands always visible on one 1012 px display track
(`PAINT_SIZE_MAX_PX + SOLID_TUNING_BANDS.pressureSize.max = 512 + 500`). The
Size / Pressure two-state switcher defines what the drag, the ± steppers and
the typed value edit (pinned semantics, option b): Size → canonical brush size
via `onBrushSizeChange(aquarellePaintCanonicalFromPx(value))` +
`commitAquarelleSelectionParam('size', …)`; Pressure → `SolidTuning.pressureSize`
via `onSolidTuningChange` / `onSolidTuningCommit` (the Render tab Pressure size
row stays — two controls, one value). One gesture = one value = one store =
one undo entry per gesture per store; `aquarelleBrushSizeBand` is
`'size' | 'pressure'`, session-only, never recorded. Pure band math lives in
`app/src/components/shared/sliderStepperBands.ts` (`sliderDualBandLayout`,
`sliderDualBandPointerValue`, `SLIDER_DUAL_BAND_COLORS`). The cursor ring and
painted footprint already grow with real pen pressure (the law above) — no
change. The studioBar SliderStepper restyle (dark rounded track, muted fill,
bright rounded thumb) is live-UAT territory (pending).
