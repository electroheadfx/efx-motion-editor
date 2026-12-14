# Dynamic Pressure size law (solidPressureRadius)

The artist's 2026-12-09 decision (quick 261209-ndg, second design) adds a REAL
dynamic size on top: the Render tab's **Pressure size** row (0..500 px,
default 200) GROWS the Solid Bristle footprint with real pen pressure —
`solidPressureRadius(brushId, amount, pressure, docHeight) = (amount/2) ·
clamp01(pressure) / docHeight` — so at full pressure the painted diameter is
the Size-set base + `amount` px (10 px base + 200 → 210 px), linearly below
it; a mouse/trackpad (no pen pressure) adds exactly 0 and paints the base.
Every other response id adds 0, and the preset exponent stays 0. The engine
adds it LAST into `brushRadius` from the sample's REAL pressure (never the
simulated speed pressure — the Stroke carries `sizePr` from raw sample
`p >= 0`); the app cursor ring reads the SAME package export
(`aquarelleFootprintFor`). The px scale is the host-fed working height
(`Engine.setWorkingHeight` — the live layer feeds `aquarelleWorkingHeight`,
the bake adapter feeds its document height, so live = committed). The
downward taper and the saturated 0..100/0..400 variants were rejected live —
low pressure must never paint below the Size-set base. Artist UAT APPROVED
2026-12-09. Never add another pressure term to the concentration or the film
without an artist decision.
