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
