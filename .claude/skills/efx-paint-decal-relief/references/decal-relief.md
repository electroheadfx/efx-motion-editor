# Decal relief — seams, constants, formulas, tests

Reference for `Skill("efx-paint-decal-relief")`.

## Seams and files

| Concern | File |
| --- | --- |
| Relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`) |
| Thickness-gated tooth law (normalized film, 261221-om0) | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility(thickness, filmRef = 0)`, `TOOTH_BURIAL_THICKNESS` 0.008 legacy fallback, `TOOTH_BURIAL_FRACTION` 0.5, `MEDIUM_FILM_REFERENCE` 8 calibrated references, `filmReferenceFor`; `aboveComposite` removed); `shaders.ts` `TOOTH_GATE_GLSL` interpolated in `displaySource` via `toothHelpers` (`reliefTooth`) AND in the surface gather (`SOLID_GATHER_UNIFORMS`, `SOLID_HEIGHT` — deposit-side burial: `solidBuried = 1.0 - toothVisibility(texture(uReliefSnap, uv).x)`, `height = mix(mix(solidTooth, 0.5, solidBuried), 0.5, rimClean)`, `uniform sampler2D uReliefSnap`), `uToothFilmRef`, `paperColourVis` (colour-channel gate; `paperColour` delegates at 1.0); `Engine.ts` `toothFilmRef` (set in `setBrush` via `filmReferenceFor(b.id)`, bound in `drawDisplay` and `bindGather`), the transient `reliefSnap` R16F target (allocated in `allocateTargets`, wiped by `docTargets`, blitted from `relief` in `beginBristles` for a surface response, bound on gather unit 13 as `uReliefSnap`) |
| Tooth-burial probe scene (261221-om0) | `packages/efx-watercolor/probe/medium-engine/probe.ts` (`tooth-burial` scene + `toothBurialParams` / `toothBurialReport` / `toothBurialFilmShape` / `TOOTH_BURIAL_BANDS` / `TOOTH_BURIAL_FALLBACK_BANDS` / `TOOTH_BURIAL_REPEAT_COUNTS` [1, 2, 4, 8]), `run.mjs` (gate registration, default brush `bristle-solid`), `compare.mjs` (bristle-merge predicate), `harness.test.ts` |
| Decal relief + normal shaders | `shaders.ts` (`reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade` / `DECAL_NORMAL_GAIN` / `DECAL_SHADE_GAIN`) |
| Engine | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` RG16F target lifecycle, `exportCanvas('reliefShade')` mode 5, `reliefDig`, `reliefErode`, `bristleReliefErode`) |
| Adapter seams | `adapter/engineAdapter.ts` (`depositDecalRelief`, `depositDecalNormal`, `captureReliefShadeFrame`) |
| Bake hook + shade handoff | `packages/efx-watercolor/src/bake/aquarelleBake.ts` (`depositPhotoRelief`, `compositePhotoPlacements(frame, placements, frameIndex, width, height, coverage, reliefShade)`, `captureFrameWithCoverage(adapter, captureReliefShade)`) |
| App relief raster / normal re-orient | `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` (`decalReliefDepthActive`, `reorientDecalNormalRaster`, `rasterizeDecalReliefPlacement`, `createDecalHeightImageLoader`) |
| App URLs / AO loader / deposit seam | `roto/physicsPaintDecalReliefBake.ts` (`resolveDecalHeightUrl`, `resolveDecalNormalUrl`, `resolveDecalAoUrl`, `createDecalOcclusionImageLoader`, `loadDecalHeightBitmap`, `createDecalReliefDepositor`, `createDecalReliefDepositSeam`) |
| Fold + compositor | `roto/physicsPaintPhotoPlacementBake.ts` (`shadeStampBytes`, `combinePhotoUnderSheetPixels`, `combinePhotoByCoveragePixels`, `createAquarellePhotoCompositor`, `resolveOcclusionImage`) |
| Ghost relief preview | `roto/physicsPaintDecalReliefPreview.ts` (`decalReliefShadeRaster`, `renderDecalReliefPreviewPixels`, `createDecalReliefPreviewMapLoader`, `DECAL_PREVIEW_*`), `view/physicsPaintDecalReliefPreview.ts` (`getDecalReliefPreviewCanvas`, `drawDecalReliefGhostPreview`, `decalReliefPreviewVersion`) |
| Relief depth UI | `view/PhysicsPaintPhotoReferenceDialog.tsx` (Compositing row after Opacity, shared Studio SliderStepper), `view/physicsPaintPhotoReferenceController.ts` (`reliefDepthPercent`, `commitReliefDepth`, default 20), `stores/efxPaintStore.ts` (`setPhotoReferenceReliefDepth`, new-track default 0.2) |
| Placement event / codec | `packages/efx-watercolor/src/payload/photoEvent.ts` (`reliefDepth`), `scriptTimelineCodec.ts` (v10 `reliefDepth`, v12 grade), `physicsPaintRotoScriptSchema.ts` (marker guard), `aquarelleRecordState.ts` (forward) |
| Bakes / Play wiring | `roto/physicsPaintRotoPlayScriptController.ts` (`resolveOcclusionImage: createDecalOcclusionImageLoader(imageStore.decalSets.value)` + `depositPhotoRelief` in Play + Apply) |

## Constants

| Constant | Value | Where |
| --- | --- | --- |
| `DECAL_RELIEF_TOOTH_WEIGHT` | 0.25 | `decalRelief.ts` / `TOOTH_GATE_GLSL` |
| `DECAL_RELIEF_PAPER_HEIGHT_MID` | 0.5 | `decalRelief.ts` / `TOOTH_GATE_GLSL` (display tooth calibration) |
| `TOOTH_BURIAL_THICKNESS` | 0.008 | `toothGate.ts` → `TOOTH_GATE_GLSL` (LEGACY raw relief gate — responses without a `MEDIUM_FILM_REFERENCE` entry) |
| `TOOTH_BURIAL_FRACTION` | 0.5 | `toothGate.ts` → `TOOTH_GATE_GLSL` (normalized film burial: gone at film ≥ 0.5) |
| `MEDIUM_FILM_REFERENCE` | table, see below | `toothGate.ts` → `filmReferenceFor` → `Engine.setBrush` → `uToothFilmRef` (calibrated from probe `tooth-burial` `filmDistribution.reliefPeak`) |
| `DECAL_NORMAL_GAIN` | 0.7 | `decalRelief.ts` → display shader |
| `DECAL_SHADE_GAIN` | 8 | `decalRelief.ts` → display shader (`nShade` only) |
| `DECAL_STAMP_LIGHT` | 1.5 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_AO` | 1.25 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_STAMP_SATURATION` | 1.06 | `physicsPaintPhotoPlacementBake.ts` |
| `DECAL_PREVIEW_*` | shader mirrors | `roto/physicsPaintDecalReliefPreview.ts` (test-pinned against `shaders.ts`) |
| `DECAL_PREVIEW_MAX_EDGE` | 1024 | `roto/physicsPaintDecalReliefPreview.ts` |

## Formulas

Deposit (`decalReliefFS` = `decalReliefDeposit`, pure since 261220-gs6 — no tooth term):

    mask  = height.a * opacity
    c     = max(0, depth * mask * height.r)
    out   = c  (additive)

The brush deposit (`reliefFS`) is pure too (`o0 = vec4(uAmount * f)`). The
paper tooth is display-time and thickness-gated (normalized film law,
261221-om0):

    toothGate(above)                      = 1 − smoothstep(0, 1, above)
    film                                  = thickness / MEDIUM_FILM_REFERENCE[responseId]     (1 = a full film)
    toothVisibility(thickness, filmRef)   = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))²
                                            TOOTH_BURIAL_FRACTION = 0.5 — full tooth at film 0, hard attenuation through 0.3–0.4 (0.12 / 0.01), exactly 0 at film ≥ 0.5 (squared gate, UAT-2 2026-12-21)
    filmRef omitted / 0 / non-finite / ≤0 → LEGACY raw gate toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))
    reliefTooth(uv, thk)                  = thk * (1 + DECAL_RELIEF_TOOTH_WEIGHT * toothVisibility(thk) * (paper.g − DECAL_RELIEF_PAPER_HEIGHT_MID))

GLSL: the `if (uToothFilmRef > 0.0){ float g = toothGate(clamp(thickness /
uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0)); return g * g; }` branch
sits BEFORE the
legacy return; `uToothFilmRef` is a display uniform bound on every draw from
`Engine.toothFilmRef` (`setBrush` → `filmReferenceFor(b.id)`; 0 = raw gate).
Non-finite input fails closed (TS twin: `toothGate → 0`, `toothVisibility → 0`).

Calibrated table (probe `tooth-burial`, landing-bag `filmDistribution.reliefPeak`,
round4 within the 5 % guard; bristle-fiber-soft measured at the UI row-1 emboss
because its landing bag carries Emboss 0 and deposits no thickness):

| response | reference | measured reliefPeak | err |
| --- | --- | --- | --- |
| bristle-round | 0.05 | 0.050048828125 | 0.098 % |
| bristle-acrylic | 0.0246 | 0.02459716796875 | 0.012 % |
| bristle-impasto-soft | 0.0959 | 0.095947265625 | 0.049 % |
| bristle-impasto-hard | 0.0813 | 0.081298828125 | 0.001 % |
| bristle-chalk | 0.0499 | 0.049896240234375 | 0.008 % |
| bristle-fiber-soft | 0.006 | 0.00603485107421875 | 0.577 % |
| bristle-solid | 0.0293 | 0.0293426513671875 | 0.145 % |
| bristle-solid-paint | 0.0293 | 0.0293121337890625 | 0.041 % |

`reliefTooth` wraps the four emboss taps (l, r, b, t) in both emboss arms; the
centre `c` stays the raw `texture(uRelief, uv).x`; `reliefTooth(uv, 0) = 0`.
Solid surface tooth reads the same `toothVisibility(thickness)` with no floor.
Both emboss arms and the colour channel read the one gate:

    paperColourVis(paper, base, vis):  tex = uTexture * vis   (lit-relief / mottle / fleck terms)
    displaySource paper call:          paperColourVis(paper, uMode == 3 ? vec3(1.0) : uPaperTint, toothVisibility(reliefAt(uv)))
    paperColour(paper, base)           = paperColourVis(paper, base, 1.0)     (paperSwatchFS / paperSheetFS byte-identical)

**Deposit-side burial — the surface gather (261221-om0 UAT, 2026-12-21).**
Artist UAT: "When I paint several strokes on the same spot, the paint is
cumulative and the height grow then the paper should fade off!" The display
gate alone could not fix it because the surface gather's deposit threshold
reads the real paper height (`SOLID_HEIGHT`): `solidTooth` from `uPaper.g`
feeds `threshold = uGrain·(1 − height) − 0.25 + featherShift` (`uGrain` 1.2),
so each stroke deposited thickness shaped by the paper and that modulation
grew with the stroke count. The ported study `placeDab` burial law, on the
same normalized film gate:

    solidBuried = 1.0 − toothVisibility(texture(uReliefSnap, uv).x)        (0 = bare paper → old gate)
    height      = mix(mix(solidTooth, 0.5, solidBuried), 0.5, rimClean)    (0.5 = neutral threshold)

`uReliefSnap` is sampler unit 13 in `bindGather` (`uToothFilmRef` is bound
there too) and reads the transient R16F `reliefSnap` target: `allocateTargets`
allocates it next to `relief` (same `[HALF_FLOAT_R]`), `docTargets` wipes and
disposes it (never in undo history), and `beginBristles` blits `relief` →
`reliefSnap` at the stroke start when `isSurfaceBristleResponse(this.brush)`
(now the ninth site of that predicate). Thickness 0 → `toothVisibility` 1 →
`solidBuried` 0 → the first stroke on bare paper is byte-identical; at film
≥ 0.5 the threshold is paper-independent and the stroke fills the valleys.
Deterministic under replay / bake (the snapshot is the replayed prior strokes'
relief). The snippet + `uReliefSnap` live ONLY in `SOLID_GATHER_UNIFORMS`
(surface gather); the neutral/extended gathers and every non-Medium brush are
byte-identical (pinned in `solidMarker.test.ts`). Pure deposit fragment
shaders stay pure — no additive tooth term anywhere.

Identity: bare paper (film 0) keeps full tooth; `reliefTooth(uv, 0) = 0` exact;
watercolor sheet (`shouldApplyPaperPass` false, no `setBrush` filmRef) keeps the
legacy raw gate / unchanged bytes; a thick film reads as pure paint (no paper
texture in the colour — the paper TINT base stays), a thin feathered edge lifts
the tooth automatically. The deposit-side burial's own identity: bare paper
`toothVisibility(0) = 1` → `solidBuried = 0` → the exact pre-fix gather gate.

Recalibration procedure: run the `tooth-burial` scene per response
(`run.mjs --gate tooth-burial --scenario tooth-burial --brush <id>`), read
`filmDistribution.reliefPeak` from `/tmp/medium-engine/tooth-burial.json`,
round to 4 decimals when `|round4 − peak| / peak ≤ 0.05` (use
`Number(peak.toPrecision(4))` for peaks < ~0.001), then re-run and assert the
chain: calibrated ≤ 5 %, buried interior 0 differing bytes, thin rim > 0,
colour rows bare/thin differ + half/thick identical, fallback `round` rows
(0.004 differs at tooth 0.5, 0.008 identical).

Probe scene fields (`tooth-burial`, sheet 1024 default): `filmRef`, `burialRaw`
(`filmRef * TOOTH_BURIAL_FRACTION`), `filmDistribution` (`reliefPeak`,
`medianFilm`, `filmP90`, `filmP99`, `coveredTexels`), `seedA` / `seedB`,
`buriedInteriorTexels` / `buriedInteriorDifferingBytes`,
`thinRimTexels` / `thinRimDifferingBytes`, `colourBands` (bare / thin / half /
thick: `thickness`, `tooth`, `diffBytes`, `maxAbsDelta`, `texels`),
`fallback` (`fallbackFilmRef`, `legacy-thin`, `legacy-buried`), and the
`repeat` rows (261221-om0 UAT): `TOOTH_BURIAL_REPEAT_COUNTS` [1, 2, 4, 8]
strokes re-painted on the same half-line box (y `LINE_Y ± 0.025·sheet`, x
0.3–0.7·sheet), `toothBurialFilmShape` on the relief field — `texels`,
`coveredTexels`, `meanThickness`, `peakThickness`, `thicknessStd`,
`paperCorr`, `paperSlope`, `paperModulation`, `belowBurialFraction`,
`meanToothVisibility`, `gradient`. Pre-fix the paper modulation scaled with
the stroke count (paperSlope ×7.7 and paperCorr ≈ 0.45 at 8 strokes);
post-fix stroke 1 equals the pre-fix row and stroke 8 holds paperSlope ×2.0,
paperCorr ≈ 0.13, gradient 0.00096 (vs 0.00483 pre-fix). Phase A paints
ONE canonical-landing-bag stroke through the adapter and toggles the paper seed
(`getPaperSeed` / `setPaperSeed(seed + 1)`) on `exportCanvas('reliefShade')`;
Phase B `resetSheet()` + `setBrush(buildBrushForStroke(brush))` + four
`depositDecalRelief` bands and diffs `exportCanvas('paper', true)` vs
`('paper', false)`.

Documented limits (261221-om0): the app `paperPass` (`app/src/lib/paperPass.ts`)
cannot read the thickness field — Studio live display is the contract, the
watercolor sheet is skipped by `shouldApplyPaperPass`; one scalar
`uToothFilmRef` follows the current/last brush (mixed-response sheets use the
last `setBrush` reference). `reliefSnap` is a per-stroke snapshot (the stroke
start's `relief`; layer strokes still read the committed sheet thickness —
pre-stroke) — residual paper-shaped relief deposited by the first stroke is
NOT erased, only its growth is arrested. The surface study `paperTint`
paper-height tint
(`0.035 * solidTooth(uv) * toothVisibility(reliefAt(uv))`) follows the same
normalized film gate (261221-om0 UAT row 2 — thick paint reads pure paint, the
0.976 support base stays; thin paint keeps the grain).

Normal detail (`decalNormalFS`): `out = vec4(nrm.rg*2 − 1, 0, clamp(A * opacity * depth))`
over-blended SRC_ALPHA/ONE_MINUS_SRC_ALPHA into RG16F `decalNormal`
(`out = xy·w + dst·(1 − w)`). Re-orient
(`reorientDecalNormalRaster`):

    (mx, my) = (nx·sign(scaleX), ny·sign(scaleY))
    doc xy   = (mx·cos θ + my·sin θ, −mx·sin θ + my·cos θ)    θ = placement rotation (canvas clockwise, doc-GL y up)

Display emboss with decal detail:

    n      = normalize((l−r)·bump + dn.x, (b−t)·bump + dn.y, 1)
    nShade = normalize(((l−r)·bump + dn.x)·DECAL_SHADE_GAIN, ((b−t)·bump + dn.y)·DECAL_SHADE_GAIN, 1)   (diffuse only)
    dn     = uDecalNormalOn > 0.5 ? texture(uDecalNormal, uv).rg · DECAL_NORMAL_GAIN : 0

The four taps `l, r, b, t` are `reliefTooth(uv, thickness)` samples (261220-gs6); the centre `c` stays raw.

Shade fold (`shadeStampBytes`):

    mask   = presence[i] / 255
    factor = (1 + (shadeByte − 128)/128) * (1 + (DECAL_STAMP_LIGHT − 1) * mask)
    AO:    factor *= 1 + (toLinear(ao/255)^DECAL_STAMP_AO − 1) * mask
    lin    = toLinear(stamp) * factor
    y      = 0.2126 r + 0.7152 g + 0.0722 b            (linear)
    sat    = y + (lin − y) * DECAL_STAMP_SATURATION
    out    = toSrgb(sat) byte + glintByte              (clamped)
    mask 0 → byte copy (white matte)

Relief-shade raster (mode 5 export): R = `floor(128 + (shade − 1)·128 + 0.5)`,
G = `clamp01(crestGlint)`, B 0, A 1.

## The 16-texture-unit budget

`displayFS` 11 · `displayLayerFS` 15 · `displaySurfaceFS` 12 ·
`displaySurfaceLayerFS` 16 (≤ 16) — pinned by the
"keeps every display variant inside the 16-texture-unit GPU budget
(67-UAT-2)" test. The surface+layer variant omits `uDecalNormal`
(`decalNormalDetail = !(layer && surface)`). Adding a 17th sampler fails the
WebGL LINK and `GL.program` throws inside `drawDisplay` — the live paint
render dies (stroke recorded, canvas blank; the first live Medium stroke
triggers it because `solidPick` turns true once a marker is on the sheet).
The GATHER's own budget (261221-om0 UAT): `bindGather` binds units 0..11
unconditionally, 12 is `uBaseB` only when `basePickupActive()`, and 13 is the
new `uReliefSnap` (transient pre-stroke thickness snapshot) — still ≤ 16
`MAX_TEXTURE_IMAGE_UNITS`; display variants keep their 11/15/12/16 counts
(no new display sampler).

## Tests

- `packages/efx-watercolor/src/playground/decalRelief.test.ts` — constants + CPU deposit mirror.
- `packages/efx-watercolor/src/playground/decalReliefEngine.test.ts` — engine deposit parity.
- `packages/efx-watercolor/src/playground/decalNormal.test.ts` — normal-detail display text on 3 variants, surface+layer omits it, budget pin (11/15/12/16).
- `packages/efx-watercolor/src/playground/toothGate.test.ts`, `relief.test.ts` — the shared thickness-gated tooth law (`toothGate`, normalized-film `toothVisibility`, `filmReferenceFor` / `MEDIUM_FILM_REFERENCE` calibration guard, pure deposits); `TOOTH_GATE_GLSL` interpolated twice (display + surface gather); `docTargets` wipes `reliefSnap`.
- `packages/efx-watercolor/src/playground/solidMarker.test.ts` — the surface gather's deposit-side burial pins (`SOLID_HEIGHT`: `solidBuried` / `height` mix, `uReliefSnap` uniform + unit 13 bind, `uToothFilmRef` bind, neutral/extended gathers byte-identical), the `reliefSnap` target lifecycle (allocated in `allocateTargets`, wiped by `docTargets`, absent from history pools, blitted in `beginBristles`), the nine `isSurfaceBristleResponse(this.brush)` sites, and the surface emboss block permutations; `underlayPickup.test.ts` / `scattering.test.ts` pin the 17 `allocateTargets` assignments.
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — probe scene registration incl. `tooth-burial`; probe run: `run.mjs --gate tooth-burial --scenario tooth-burial` + the assertion chain (calibrated ≤ 5 %, buried 0 differing / thin rim > 0, colour bands, fallback rows, repeat rows), and `run.mjs --gate neutral-identity && compare.mjs neutral-identity` → PASS.
- `packages/efx-watercolor/src/playground/emboss.test.ts` — emboss unchanged neutral identities.
- `packages/efx-watercolor/src/bake/aquarelleBake.photoEvent.test.ts` — shade capture order (deposit → shade → composite), OFF frames with active placements, reliefShade null on posed frames.
- `app/.../roto/physicsPaintDecalRelief.test.ts` — depth gate, normal re-orient math, height loader.
- `app/.../roto/physicsPaintDecalReliefBake.test.ts` — URL resolvers, AO loader, depositor normal→AO order, seam.
- `app/.../roto/physicsPaintDecalReliefPreview.test.ts` — CPU preview port, drift guard vs shader literals.
- `app/.../roto/physicsPaintPhotoPlacementBake.test.ts` — `shadeStampBytes`, AO, presence mask, compositor fold + coverage + occlusion.
- `app/.../view/PhysicsPaintReferenceGhost.test.ts` — preview routing; `decalReliefPreviewVersion` dep.
- `app/.../roto/physicsPaintRotoPlayScriptController.decalRelief.test.ts` — Play/Apply wiring.

## UAT history (2026-12-19, all approved)

- Relief depth default 20 % (store + controller; 50 % in the 67-UAT-2 ruling, moved to 20 % by quick 261219-p9u); depth 0 exact neutral.
- Normal-detail mix: gain 0.35 → 0.7 at the 0.5 default (the constant stands after quick 261219-p9u moved the new-track default to 0.2); `DECAL_SHADE_GAIN`
  for diffuse only (specular keeps `n`).
- Fold in linear light (was a tMin-anchored transmittance fold that could
  not darken a light albedo); presence mask so the white matte is never
  lit; `DECAL_STAMP_LIGHT` 0.72 → 1.5 with AO + saturation curve.
- Ghost pre-paint bump preview (emboss + fold on the CPU).
- 16-unit regression fixed by omitting `uDecalNormal` from the live
  surface+layer display.
- Relief erosion (67-02): Cmd+drag negative-uAmount dig replaces the old
  smoothing.

## UAT history — 261221-om0 (2026-12-21)

- Normalized film display gate + squared toothVisibility + display granulation
  gate (UAT-2 / UAT-3), `MEDIUM_FILM_REFERENCE` calibration table.
- Artist UAT bug: "When I paint several strokes on the same spot, the paint is
  cumulative and the height grow then the paper should fade off!" and "the
  relief on paint with the paper is higher than the paper bump!" → root cause:
  the surface gather's deposit-side paper-height threshold (`SOLID_HEIGHT`)
  kept modulating the deposited thickness by the paper layout on every stroke.
  Fix: deposit-side burial (`solidBuried = 1 − toothVisibility(uReliefSnap)`),
  probe `tooth-burial` repeat rows.
