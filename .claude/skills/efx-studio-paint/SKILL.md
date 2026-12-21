---
name: efx-studio-paint
description: EFX Motion Studio paint engine — entry point and router for every paint/compositing change (Physic Paint, Studio watercolor washes, acrylic bristle media). Owns the one dab law (pigment replacement with coverage, the Body cliff) and routes to the focused paint skills: efx-paint-edge-layer (Opacity / Edge blur / Feather noise / stroke layer), efx-paint-fibers, efx-paint-emboss-light, efx-paint-solid-bristle (Medium response, study tips, tip sampler, tip spacing modes — Projection / Brush / Spray, SolidTuning, Pressure size dynamic size, pen pressure, stable stroke heading for slow-draw tip rotation, cursor preview = render, corner tip law — span foreshorten in both surface arms, live-only look-ahead hold, corner commit + miter, corner tip noise fade, zero added draw latency), efx-paint-parity-cache (live = committed, bake, KEY = CACHE, sheet cache, capture merge), efx-paint-photo-placement (photo placement script event, its fields — blendMode / reliefDepth / colour grade, bake dab law, commit law, designation, wireframe, list/modals), efx-paint-decal-relief (Phase 67 decal relief: Relief depth, Height/Normal/AO maps, shade fold, thickness-gated display tooth law v2 — toothVisibility / TOOTH_BURIAL_FRACTION 0.5 / calibrated MEDIUM_FILM_REFERENCE / filmReferenceFor / raw TOOTH_BURIAL_THICKNESS 0.008 fallback, paper-free SOLID_HEIGHT deposit, paperColourVis / granGate gated reads, relative solidSurf, manual-only Replace, ghost relief preview, relief erode, 16-texture-unit budget), efx-paint-auto-color (press-time Auto-color sampling, photo colour-reference sampler, painted-image composite law, designation chain), efx-paint-editor-composite (cache → editor: flattened frame, transmittance → pigment alpha, paper pass, fond multiply, monitor/preview/export). Keywords: paint, Studio, Physic Paint, watercolor, acrylic, bristle, compositing, auto-color, photo placement, photo reference, colour grade, hue, saturation, contrast, exposure, relief depth, decal relief, decal normal, AO, relief shade, paper tooth, paper grain, impasto thickness, toothVisibility, filmRef, filmReferenceFor, MEDIUM_FILM_REFERENCE, TOOTH_BURIAL_FRACTION, TOOTH_BURIAL_THICKNESS, paperColourVis, granGate, SOLID_HEIGHT, paper-free deposit, relative solidSurf, manual Replace, Body grain, Blend label, texture unit budget, 16 samplers, editor monitor, export, committed frame. Load FIRST before touching the aquarelle engine (@efxlab/efx-watercolor), its Studio layers, the key/sheet path, the capture merge, brush/mutation recording, medium records, or anything that changes what the paint looks like — then load the focused skill this router names.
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
- **Paper tooth is display-only and thickness-gated (261220-gs6; paper tooth
  v2 quick 261221-vac, PROJ-15 / D-06).** Tooth visibility is a function of
  the paint's OWN thickness (the relief field `texture(uRelief, uv).x`),
  never the coverage channel. The Medium surface responses read the UNSQUARED
  normalized film gate: `film = thickness / MEDIUM_FILM_REFERENCE[responseId]`,
  `toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness /
  filmRef / TOOTH_BURIAL_FRACTION))`, `TOOTH_BURIAL_FRACTION = 0.5` — full
  tooth at film 0 (bare paper), exactly 0 at film >= 0.5. The frozen table
  covers the eight Medium surface responses and is CALIBRATED from ONE
  full-pressure (p = 1.0) single stroke on a fresh sheet after the paper-free
  deposit: `MEDIUM_FILM_REFERENCE[id] = Number((2 * medianFilm).toPrecision(4))`
  (`filmReferenceFor`; the `tooth-burial` probe asserts `calibrationError <=
  0.01`, `toothAtMedian <= 1e-4`, `toothAtP90/P99 === 0`). A response without
  an entry (watercolor, Pen 1B, unknown ids) keeps the legacy raw gate
  `toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))` (0.008).
  `Engine.setBrush` stores `filmReferenceFor(b.id)`; `Engine.drawDisplay`
  binds `uniform float uToothFilmRef` per draw. The surface gather's deposit
  is PAPER-FREE (law 1): its height is the neutral `SOLID_HEIGHT`
  (`float height = 0.5;`, the `uPaper` / `uSolidToothLo` / `uSolidToothHi`
  uniforms are gone) so the thickness field carries only the paint's own
  shape at every stroke count. Deposits are pure: `reliefFS`
  `o0 = vec4(uAmount * f)`, `decalReliefFS` `max(0, uDepth * mask * t.r)` —
  the tooth is NEVER a deposit term. ONE `TOOTH_GATE_GLSL` is interpolated
  only in `displaySource` (`toothHelpers`); the five gated reads:
  `reliefTooth` wraps the four emboss taps (centre `c` stays raw;
  `reliefTooth(uv, 0) = 0` exactly); `solidSurf`'s paper term is RELATIVE
  (law 3: `amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth *
  toothVisibility(thickness) * (tooth - 0.5))` — the paint relief always
  out-reads the paper emboss); `paperColourVis(paper, base, vis)` scales the
  `uTexture` colour multiply (`paperColour(paper, base)` stays the vis-1.0
  delegate so the paper swatch/sheet are byte-identical); the display
  granulation multiplies by `toothVisibility` through `granGate` (layer arm:
  max of `uRelief` and `uLayerRelief`); the study paper tint
  `0.035 * solidTooth(uv)` is gated. The Body grain row / `uSolidBodyGrain` /
  `bodyGrain` stay gone (13-key `SolidTuning`; a legacy `bodyGrain` bag fails
  closed). Light-touch Replace is RETIRED (law 4): the eight Medium presets
  carry `reliefReplace: 0`, the per-dab pressure/speed drive is gone, and
  `const replace = P.reliefReplace;` is the manual-only owk law — the Render
  tab `Replace` row (0..100), the canonical key, the record key and the
  owk erode/layer per-texel weight stay; default 0 = inert, light strokes
  accumulate. Documented limits: bristle-solid / bristle-solid-paint are
  pressure-invariant (calibrated, not used for the light/accumulation rows);
  watercolor and Pen 1B keep the raw gate; the layer granulation gate is the
  max of the two relief channels (`reliefAt` is not in scope before
  `layerMix`); the law-3 fallback lever `SOLID_PAPER_RELIEF_WEIGHT` exists
  only if the 0.4 `paperDepth` weight fails the probe dominance row; the
  probe ink-parity bundle is stale and out of scope.

## Paint skill family — load the focused skill(s) for the surface you touch

| Skill | Load it for |
| --- | --- |
| `efx-paint-edge-layer` | Global Opacity (`edgeFade`, shown inverted 100 = opaque), the transient stroke layer and its coefficient-space commit, Edge blur, Feather noise / Feather falloff, the neutral/extended gather permutation |
| `efx-paint-fibers` | The Fibers section (Fiber warp / line / cells / value) and the drawn bristle trellis: lane scales the film + scattering S, never the cover |
| `efx-paint-emboss-light` | `LightSettings`, the relief/thickness map, the one-source emboss shading with the view-fixed Blinn sheen, exact neutral identities, the Emboss 0..5 row |
| `efx-paint-solid-bristle` | Solid Bristle (`bristle-solid`), Solid paint (`bristle-solid-paint`) and the eight shared surface responses, the Pen 1B exception, bundled study tips, the stroke-anchored tip sampler (Tip blur / Sampling / Motion blur), the tip spacing law (quick 261213-tpo UAT-approved: Projection / Brush / Spray — one whole-tip impression per N document px, per-response mode memory, recorded u16 `tipOffset`), the stable stroke heading law (`tipHeading.ts` — slow-draw tip rotation, the cursor ring reads the same law), the surface marker law, `SolidTuning` and the Pressure size dynamic-size pressure law, the manual-only Replace law (`reliefReplace` default 0, RG Y-lane per-texel weight, no per-dab drive), and the corner tip law (span foreshorten in both surface arms, live-only look-ahead hold, corner commit + queue-position miter, corner tip noise fade — zero added draw latency) |
| `efx-paint-parity-cache` | Live = committed parity, the bake/replay arbiter, per-stroke seeds, KEY = CACHE, the sheet cache, the capture merge, re-render adoption, first-paint pickup and cache cost |
| `efx-paint-photo-placement` | Photo placement as a script event: `AquarellePhotoEvent` (incl. `blendMode`, `reliefDepth`, the colour grade), Reference Paint, the bake photo compositor (the engine's dab law from `captureCoverageFrame` / `combinePhotoByCoveragePixels`), the stamp grade + fold hooks, the commit law (plain `coverage-composite`), designation, wireframe placeholder, list/modal rows, delete + raster |
| `efx-paint-decal-relief` | Phase 67 decal relief: Relief depth (Height-map deposit into the R16F thickness field), decal normal-detail target (`depositDecalNormal`, `DECAL_NORMAL_GAIN`, `DECAL_SHADE_GAIN`), AO (`DECAL_STAMP_AO`), the linear-light shade fold (`captureReliefShadeFrame` mode 5, `shadeStampBytes`, `DECAL_STAMP_LIGHT`/`DECAL_STAMP_SATURATION`), the shared thickness-gated display tooth law (`toothVisibility` normalized film gate `TOOTH_BURIAL_FRACTION` 0.5 + calibrated `MEDIUM_FILM_REFERENCE` / `filmReferenceFor` / `uToothFilmRef`, raw `TOOTH_BURIAL_THICKNESS` 0.008 fallback; `paperColourVis`, `granGate`, paper-free `SOLID_HEIGHT`; interpolated only in `displaySource` via `toothHelpers` / `reliefTooth`), relief erosion (`reliefDig`), the ghost relief preview, and the 16-texture-unit display budget |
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
   is thickness (never coverage), and the thickness field is PAPER-FREE.**
   The tooth is display-time only (`reliefTooth` / `toothVisibility(thickness,
   filmRef)` / `paperColourVis` / `granGate` / study tint): never bake it
   into a deposit (`reliefFS` / `decalReliefFS` stay pure) and never add a
   thickness floor (`bodyGrain` was removed; 261220-gs6). The surface gather's
   height is the neutral `SOLID_HEIGHT` (`float height = 0.5;`) — a
   paper-shaped deposit shows the grain at every stroke count (law 1). The
   Medium gate is the UNSQUARED normalized film `thickness / filmRef` with
   `TOOTH_BURIAL_FRACTION` 0.5 and the measured `MEDIUM_FILM_REFERENCE` table
   (recalibrate with the tooth-burial probe after any deposit change — a
   full-pressure stroke must read tooth 0, a light single stroke tooth > 0).
   `solidSurf`'s paper term is relative (law 3) so the paint relief always
   out-reads the paper emboss; Replace defaults to 0 so light strokes
   accumulate. Load `Skill("efx-paint-decal-relief")` for the constants,
   probes and documented limits.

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
