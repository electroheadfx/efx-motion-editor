---
name: efx-studio-paint
description: EFX Motion Studio paint engine — entry point and router for every paint/compositing change (Physic Paint, Studio watercolor washes, acrylic bristle media). Owns the one dab law (pigment replacement with coverage, the Body cliff) and routes to the focused paint skills: efx-paint-edge-layer (Opacity / Edge blur / Feather noise / stroke layer), efx-paint-fibers, efx-paint-emboss-light, efx-paint-solid-bristle (Medium response, study tips, tip sampler, tip spacing modes — Projection / Brush / Spray, SolidTuning, Pressure size dynamic size, pen pressure, stable stroke heading for slow-draw tip rotation, cursor preview = render, corner tip law — span foreshorten in both surface arms, live-only look-ahead hold, corner commit + miter, corner tip noise fade, zero added draw latency), efx-paint-parity-cache (live = committed, bake, KEY = CACHE, sheet cache, capture merge), efx-paint-photo-placement (photo placement script event, its fields — blendMode / reliefDepth / colour grade, bake dab law, commit law, designation, wireframe, list/modals), efx-paint-decal-relief (Phase 67 decal relief: Relief depth, Height/Normal/AO maps, shade fold, the thickness-gated tooth law — normalized film: toothVisibility / TOOTH_BURIAL_FRACTION 0.5, MEDIUM_FILM_REFERENCE per-response table, filmReferenceFor, uToothFilmRef, legacy TOOTH_BURIAL_THICKNESS 0.008 fallback, colour gate paperColourVis, the surface-gather deposit-side burial SOLID_HEIGHT / uReliefSnap pre-stroke snapshot, probe scene tooth-burial — ghost relief preview, relief erode, 16-texture-unit budget), efx-paint-auto-color (press-time Auto-color sampling, photo colour-reference sampler, painted-image composite law, designation chain), efx-paint-editor-composite (cache → editor: flattened frame, transmittance → pigment alpha, paper pass, fond multiply, monitor/preview/export). Keywords: paint, Studio, Physic Paint, watercolor, acrylic, bristle, compositing, auto-color, photo placement, photo reference, colour grade, hue, saturation, contrast, exposure, relief depth, decal relief, decal normal, AO, relief shade, paper tooth, paper grain, impasto thickness, toothVisibility, TOOTH_BURIAL_THICKNESS, TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, uToothFilmRef, paperColourVis, normalized film, tooth-burial, Body grain, Blend label, texture unit budget, 16 samplers, editor monitor, export, committed frame. Load FIRST before touching the aquarelle engine (@efxlab/efx-watercolor), its Studio layers, the key/sheet path, the capture merge, brush/mutation recording, medium records, or anything that changes what the paint looks like — then load the focused skill this router names.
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
- **Paper tooth is display-time and thickness-gated on the normalized medium
  film (261220-gs6, PROJ-15 / D-06, artist UAT approved 2026-12-20; normalized
  film law quick 261221-om0).** Tooth visibility is a function of the paint's
  OWN thickness (the relief field `texture(uRelief, uv).x`), never the
  coverage channel: `film = thickness / MEDIUM_FILM_REFERENCE[responseId]`,
  `toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef
  / TOOTH_BURIAL_FRACTION))²` (the squared gate, UAT-2 2026-12-21 — the grain
  attenuates hard through film 0.3–0.4: 0.12 / 0.01), `TOOTH_BURIAL_FRACTION =
  0.5` — full tooth at film 0 (bare paper), exactly 0 at film ≥ 0.5 (half a
  full film buries the grain). `MEDIUM_FILM_REFERENCE` is a frozen per-response table in
  `toothGate.ts` calibrated on the probe scene `tooth-burial`'s landing-bag
  `filmDistribution.reliefPeak` (the 8 Medium surface responses; `filmRef` 0
  — Pen 1B, watercolor, unknown — keeps the legacy raw gate
  `toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))`, 0.008).
  `uToothFilmRef` is bound on every display draw from `Engine.setBrush` →
  `filmReferenceFor(b.id)`. `TOOTH_GATE_GLSL` is interpolated in TWO places:
  (1) `displaySource` (`toothHelpers`): `reliefTooth` wraps the four emboss
  taps (centre `c` stays raw; `reliefTooth(uv, 0) = 0` exactly), `solidSurf`
  reads `toothVisibility(thickness)` with no floor (the Body grain row /
  `uSolidBodyGrain` / `bodyGrain` are gone — 13-key `SolidTuning`; a legacy
  `bodyGrain` bag fails closed), and the colour channel follows the same gate
  (`paperColourVis`: `tex = uTexture * vis`; `paperColour` delegates at 1.0);
  (2) the surface gather (`SOLID_GATHER_UNIFORMS`, `SOLID_HEIGHT`) — the
  deposit-side burial (261221-om0 UAT: the artist saw the thickness field keep
  growing paper-shaped relief under repeated strokes): the gather's
  paper-height threshold is mixed to the neutral 0.5 by
  `solidBuried = 1 − toothVisibility(texture(uReliefSnap, uv).x)`, where
  `reliefSnap` is the sheet thickness at stroke start (`Engine.beginBristles`
  blits `relief` → `reliefSnap` for a surface response — the NINTH
  `isSurfaceBristleResponse` site; `bindGather` binds unit 13 `uReliefSnap`
  and `uToothFilmRef`; `reliefSnap` is transient, wiped by `docTargets`,
  never in undo history). Repeated strokes on the same spot deposit with a
  paper-independent threshold and FILL the valleys. First stroke on bare
  paper: `toothVisibility(0) = 1` → burial 0 → byte-identical. The
  non-surface gathers (neutral/extended) and every non-Medium brush stay
  byte-identical (no `uReliefSnap` / `toothVisibility` / `uToothFilmRef`).
  The pure deposit fragment shaders stay pure: `reliefFS` `o0 = vec4(uAmount *
  f)`, `decalReliefFS` `max(0, uDepth * mask * t.r)` — the tooth is NEVER an
  additive deposit term; the burial only removes the paper-height modulation
  from the gather's coverage threshold.
  Limits: the app `paperPass` cannot read thickness (Studio live display is
  the contract; watercolor skipped); one scalar `uToothFilmRef` follows the
  current/last brush; `reliefSnap` is a per-stroke snapshot (layer strokes
  read the committed sheet thickness — pre-stroke), so paper-shaped relief
  deposited by the very first stroke is NOT erased — its growth is arrested.
  The surface study `paperTint` paper-height tint
  (`0.035 · solidTooth(uv)`) follows the same `toothVisibility` gate
  (261221-om0 UAT row 2 — thick paint reads pure paint, the 0.976 support
  base stays).

## Paint skill family — load the focused skill(s) for the surface you touch

| Skill | Load it for |
| --- | --- |
| `efx-paint-edge-layer` | Global Opacity (`edgeFade`, shown inverted 100 = opaque), the transient stroke layer and its coefficient-space commit, Edge blur, Feather noise / Feather falloff, the neutral/extended gather permutation |
| `efx-paint-fibers` | The Fibers section (Fiber warp / line / cells / value) and the drawn bristle trellis: lane scales the film + scattering S, never the cover |
| `efx-paint-emboss-light` | `LightSettings`, the relief/thickness map, the one-source emboss shading with the view-fixed Blinn sheen, exact neutral identities, the Emboss 0..5 row |
| `efx-paint-solid-bristle` | Solid Bristle (`bristle-solid`), Solid paint (`bristle-solid-paint`) and the eight shared surface responses, the Pen 1B exception, bundled study tips, the stroke-anchored tip sampler (Tip blur / Sampling / Motion blur), the tip spacing law (quick 261213-tpo UAT-approved: Projection / Brush / Spray — one whole-tip impression per N document px, per-response mode memory, recorded u16 `tipOffset`), the stable stroke heading law (`tipHeading.ts` — slow-draw tip rotation, the cursor ring reads the same law), the surface marker law, `SolidTuning` and the Pressure size dynamic-size pressure law, and the corner tip law (span foreshorten in both surface arms, live-only look-ahead hold, corner commit + queue-position miter, corner tip noise fade — zero added draw latency) |
| `efx-paint-parity-cache` | Live = committed parity, the bake/replay arbiter, per-stroke seeds, KEY = CACHE, the sheet cache, the capture merge, re-render adoption, first-paint pickup and cache cost |
| `efx-paint-photo-placement` | Photo placement as a script event: `AquarellePhotoEvent` (incl. `blendMode`, `reliefDepth`, the colour grade), Reference Paint, the bake photo compositor (the engine's dab law from `captureCoverageFrame` / `combinePhotoByCoveragePixels`), the stamp grade + fold hooks, the commit law (plain `coverage-composite`), designation, wireframe placeholder, list/modal rows, delete + raster |
| `efx-paint-decal-relief` | Phase 67 decal relief: Relief depth (Height-map deposit into the R16F thickness field), decal normal-detail target (`depositDecalNormal`, `DECAL_NORMAL_GAIN`, `DECAL_SHADE_GAIN`), AO (`DECAL_STAMP_AO`), the linear-light shade fold (`captureReliefShadeFrame` mode 5, `shadeStampBytes`, `DECAL_STAMP_LIGHT`/`DECAL_STAMP_SATURATION`), the shared thickness-gated tooth law (normalized film — `toothVisibility`, `TOOTH_BURIAL_FRACTION` 0.5, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`, `uToothFilmRef`, legacy `TOOTH_BURIAL_THICKNESS` 0.008; colour gate `paperColourVis`; interpolated in `displaySource` via `toothHelpers` / `reliefTooth` AND in the surface gather's deposit-side burial — `SOLID_HEIGHT`, `uReliefSnap` pre-stroke thickness snapshot, `reliefSnap` target), the probe scene `tooth-burial` (with the repeat rows), relief erosion (`reliefDig`), the ghost relief preview, and the 16-texture-unit display budget |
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
   is thickness, never coverage.** The tooth is display-time (`reliefTooth` /
   `toothVisibility`) PLUS the surface gather's deposit-side burial
   (`SOLID_HEIGHT`: `solidBuried = 1 − toothVisibility(reliefSnap)` mixes the
   paper-height threshold to the neutral 0.5 — 261221-om0 UAT: several strokes
   on the same spot must bury the paper grain). Never bake a tooth term into a
   deposit (`reliefFS` / `decalReliefFS` stay pure) and never add a thickness
   floor (`bodyGrain` was removed; 261220-gs6). Since quick 261221-om0 the gate is
   a normalized medium film: `film = thickness / MEDIUM_FILM_REFERENCE[id]`,
   buried at film ≥ `TOOTH_BURIAL_FRACTION` (0.5) — check the response's
   reference and `uToothFilmRef` (a filmRef 0 response, e.g. Pen 1B or
   watercolor, keeps the legacy raw `TOOTH_BURIAL_THICKNESS` 0.008 gate).
   Thick paint carries none; the colour channel follows the same gate
   (`paperColourVis`). Reproduce with the `tooth-burial` probe repeat rows
   (`paperCorr` / `paperSlope` / `paperModulation` must not grow with the
   stroke count). Load `Skill("efx-paint-decal-relief")` for the
   constants and the `tooth-burial` probe.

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
- paper tooth / normalized film touched: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (+ assertion chain), then `run.mjs --gate neutral-identity` and `compare.mjs neutral-identity` → `RESULT: PASS — all 12 fields equal`
- a live UAT row naming the exact surface (live / committed / re-render)

The focused skills carry their surface-specific gates.
