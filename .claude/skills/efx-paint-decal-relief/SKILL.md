---
name: efx-paint-decal-relief
description: EFX paint decal relief (Phase 67 / 67-UAT-2) — the photo placement's Relief depth (reliefDepth on the track + the placement event, Height-map relief deposit into the engine's R16F thickness field), the decal normal-detail target (RG16F, depositDecalNormal, reorientDecalNormalRaster, decalNormalFS, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN / nShade), the occlusion AO map (resolveDecalAoUrl, createDecalOcclusionImageLoader, DECAL_STAMP_AO), the linear-light decal stamp fold (captureReliefShadeFrame / exportCanvas('reliefShade') mode 5, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_SATURATION, presence mask, crest glint), the shared thickness-gated display tooth law v2 (TOOTH_GATE_GLSL: toothGate, toothVisibility, TOOTH_BURIAL_FRACTION 0.5, the calibrated MEDIUM_FILM_REFERENCE table, filmReferenceFor, uToothFilmRef, raw TOOTH_BURIAL_THICKNESS 0.008 fallback; interpolated only in displaySource via toothHelpers / reliefTooth / paperColourVis / granGate; paper-free SOLID_HEIGHT deposit, relative solidSurf), relief erosion (64 / 67-02: Cmd+drag reliefDig, negative-uAmount dig, erode only, no paint), the ghost decal-relief preview (drawDecalReliefGhostPreview, getDecalReliefPreviewCanvas, decalReliefShadeRaster, decalReliefPreviewVersion), and the 16-texture-unit display budget (decalNormalDetail drops uDecalNormal on the live surface+layer display; no variant may exceed MAX_TEXTURE_IMAGE_UNITS). Keywords: decal relief, Relief depth, reliefDepth, Height map, Normal map, AO, occlusion, micro-shadows, relief shade, reliefShade, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_AO, DECAL_STAMP_SATURATION, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, depositDecalRelief, depositDecalNormal, decalReliefFS, decalNormalFS, captureReliefShadeFrame, tooth gate, toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS, TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, uToothFilmRef, paperColourVis, granGate, SOLID_HEIGHT, paper-free deposit, relative solidSurf, reliefTooth, paper grain, relief erode, relief dig, reliefDig, Cmd+drag, ghost relief preview, texture unit budget, MAX_TEXTURE_IMAGE_UNITS, sampler budget, 67-UAT-2. Load before touching decal relief depth, the bake decal relief deposit, decal normal/AO maps, the relief-shade fold, the ghost relief preview, relief erosion, the tooth gate, or any display shader sampler list.
---

# EFX Paint — decal relief, the shade fold and the texture budget (Phase 67)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Reference: `references/decal-relief.md` (seams,
constants, formulas, tests, UAT history). Photo placements themselves:
`Skill("efx-paint-photo-placement")`. Light + emboss: `Skill("efx-paint-emboss-light")`.
Auto-color / colour reference: `Skill("efx-paint-auto-color")`.

## Relief depth — the switch

`reliefDepth` is a per-placement display preference, 0..1, default **0.2**
(20 %, quick 261219-p9u; the store's new-track default and the controller's
no-track fallback agree). It lives on the `PhotoReferenceTrack`
(`setPhotoReferenceReliefDepth`, fail-closed, no undo/revision bump), rides
the `AquarellePhotoEvent` (AQTL v10+; a v9 photo decodes depth 1), and the
modal's Compositing row sits after Opacity (`reliefDepthAvailable` gates a
non-decal source with the "Relief depth needs a decal with a Height map"
tooltip). The canonical photo display encoder carries it (save/sync
fingerprint rotation). Depth **0 is the exact neutral** of every relief
effect (Height, Normal, AO): no deposit, byte-identical frame.

## The bake deposit — both the engine's thickness field

`depositPhotoRelief` (the `AquarelleBakeOptions` hook, called per turn after
the strokes) → `createDecalReliefDepositSeam(adapter, size, decalSets)` →
per placement with maps (the decal set manifest):
`resolveDecalHeightUrl` → `loadDecalHeightBitmap` →
`rasterizeDecalReliefPlacement` (same placement mapping as the diffuse
stamp) → `adapter.depositDecalRelief` → `Engine.depositDecalRelief`
(`decalReliefFS`, ADDITIVE `gl.blendFunc(ONE, ONE)` into the R16F
`relief` field). The CPU mirror is `decalReliefDeposit` in
`packages/efx-watercolor/src/playground/decalRelief.ts` — the fragment is the
GPU copy of that function:

    mask  = height.a * opacity                      (opacity mask × placement opacity)
    c     = max(0, depth * mask * height.r)          (pure deposit — no tooth term, 261220-gs6)
    out   = c  (additive)

The deposit clamps at 0 (negative runs already dug are kept). The brush
deposit (`reliefFS`) is pure thickness too (`o0 = vec4(uAmount * f)`); the
paper tooth is display-time and thickness-gated (see the tooth law below).
The Solid gather is paper-free as well (quick 261221-vac law 1): `SOLID_HEIGHT
= '  float height = 0.5;'` — `uPaper`, `uSolidToothLo` and `uSolidToothHi`
are dropped from `SOLID_GATHER_UNIFORMS` and `bindGather`; the gathered
height carries no paper modulation, so the relief field measures the paint's
own thickness only.
The same thickness field then feeds `displayFS`'s emboss block — see
`Skill("efx-paint-emboss-light")`.

**Normal detail (67-UAT normal-detail mix).** `resolveDecalNormalUrl` →
`reorientDecalNormalRaster` (mirror by a negative scale, then rotate the
vector components into the document frame — canvas θ clockwise, doc-GL y-up;
nz stays in B, mask in A) → `adapter.depositDecalNormal` →
`Engine.depositDecalNormal` → `decalNormalFS` over-blend
(SRC_ALPHA/ONE_MINUS_SRC_ALPHA; `w = mask · opacity · depth`) into the
lazily-created RG16F `decalNormal` target (outside `docTargets()`; cleared
with the sheet, carried across resize, freed with the document).
`DECAL_NORMAL_GAIN = 0.7` (0.35 at depth 1.0 → 0.7 at the 0.5 default: same
crest-glint read). `DECAL_SHADE_GAIN = 8` scales ONLY the diffuse shade
normal (`nShade`); the crest glint keeps the unscaled `n`. `uDecalNormalOn`
gates the term — 0 (no raster) leaves the emboss byte-identical.

**AO / micro-shadows.** `resolveDecalAoUrl` +
`createDecalOcclusionImageLoader(decalSets)` (memoized per URL) →
`resolveOcclusionImage` in the compositor deps; the AO byte (manifest tags
it sRGB) is sRGB-decoded, raised to `DECAL_STAMP_AO = 1.25` and multiplied
in linear light, mask-gated: `factor *= 1 + (aoLin^1.25 − 1)·mask`.

## The shade fold — the decal is lit on the blank bake sheet

The display emboss (`uReliefBump`, `uLightIntensity`, `uSpecHalf`) scales
pigment transmittance, and the bake composites the decal under the sheet —
shade 1 there. So the bake captures the engine's own **relief-shade raster**
(`captureReliefShadeFrame` → `exportCanvas('reliefShade')`, mode 5: R =
round(128 + (shade − 1)·128), G = clamp01(crestGlint), B 0, A 1) in the same
adapter slot as the frame and hands it to `compositePhotoPlacements` as the
**7th argument** (only when photo placements are active on the frame; null
on posed frames like the coverage raster). `shadeStampBytes` folds it onto
the white-matted stamp in LINEAR light:

    mask   = presence byte / 255                (0 = white matte, byte-copy)
    factor = (1 + (shadeByte − 128)/128) · (1 + (DECAL_STAMP_LIGHT − 1)·mask)
    ∘ AO:  factor *= 1 + (aoLin^DECAL_STAMP_AO − 1)·mask
    stamp  = toSrgb(toLinear(stampT) · factor)
    stamp  = y + (stamp − y)·DECAL_STAMP_SATURATION      (Rec.709 luma, linear)
    out    = encode(stamp) + glintByte                   (byte-additive, clamped)

`DECAL_STAMP_LIGHT = 1.5`, `DECAL_STAMP_SATURATION = 1.06`. A texel with
`mask = 0` is copied byte-for-byte (the white matte is never lit); a flat
shade byte 128 and glint 0 are the exact neutral; alpha is copied. The fold
is applied by `combinePhotoByCoveragePixels` (primary) and
`combinePhotoUnderSheetPixels` (fallback) — both take
`(…, blendMode, presence, reliefShade, occlusion)`.

## Ghost preview — the baked look before Paint

`drawDecalReliefGhostPreview` (in `drawReferenceGhost`, before the plain
ghost) renders the CPU port of the emboss + fold on a cached canvas:
`decalReliefShadeRaster` mirrors the display shader literals
(`DECAL_PREVIEW_*`, drift-guarded by tests), `shadeStampBytes` does the fold,
the cache key covers sourceRef / transform / zoom / reliefDepth / opacity /
grade / light. Maps decode async: `decalReliefPreviewVersion` bumps when the
Height/Normal/AO loader settles and the ghost layer re-draws (the layer's
effect depends on the signal). No maps, depth 0, or a plain image → fall
through to the plain ghost (`drawReferencePlacementGraded`).

## Relief erosion — Cmd+drag digs the thickness field (67-02)

A Cmd-held (`s.smoothRelief`) stroke replaces the earlier relief-smoothing
path: `Engine.reliefDig` is the NEGATIVE deposit through `reliefFS` —
`drawRelief(-amount)` under `FUNC_ADD / ONE / ONE` (c' = c − amount·f), then
a `MAX`-equation `drawRelief(0)` pass clamps at c = 0. Same tip footprint
and dry re-threshold as the deposit (the deposit carries no tooth term since
261220-gs6). Relief ONLY: no pigment, no
water, no coverage, no sim wake; undo rides the wake-free `touch(...)` taken
first (the relief pool snapshots `this.relief`). `Emboss 0` → digAmount 0
(inert: no dab, no rng, no touch); a bristle response erodes through its
REAL coverage (`bristleReliefErode`); an open layer stroke erodes nothing on
the sheet. Shortcut help: "⌘ + drag — Erode the relief (no paint)".

## The shared thickness-gated display tooth law v2 (67-07, 261220-gs6, 261221-vac)

ONE GLSL helper (`TOOTH_GATE_GLSL` in `shaders.ts`) and its TS twin
(`toothGate.ts`): `toothGate(above) = 1 − smoothstep(0, 1, above)`. TWO
gates share it:

- **Normalized film gate** (quick 261221-vac, Medium responses):
  `toothVisibility(thickness, filmRef) = toothGate(clamp(thickness / filmRef
  / TOOTH_BURIAL_FRACTION, 0, 1))`, `TOOTH_BURIAL_FRACTION = 0.5`. Full tooth
  at film 0, exactly 0 at film ≥ 0.5, UNSQUARED. `filmRef` is the frozen
  per-response `MEDIUM_FILM_REFERENCE` entry (raw relief-field thickness of
  one full-pressure p = 1.0 single stroke on a fresh sheet, calibrated after
  the paper-free deposit): `ref = Number((2 * medianFilm).toPrecision(4))`.
  The probe `tooth-burial` asserts `calibrationError <= 0.01` for every entry.
  TS `filmReferenceFor(responseId)` returns 0 for unknown ids (own-property
  lookup). The GLSL `toothVisibility(float thickness)` reads
  `uniform float uToothFilmRef`, bound per brush in `Engine.setBrush` and per
  draw in `drawDisplay`; 0 falls back to the raw gate.
- **Legacy raw gate** (watercolor, Pen 1B, unknown ids):
  `toothVisibility(thickness) = toothGate(clamp(thickness /
  TOOTH_BURIAL_THICKNESS, 0, 1))`, `TOOTH_BURIAL_THICKNESS = 0.008` raw
  relief units (measured solid-film median 0.006397 keeps ≈0.10, p90
  0.007744, p99 0.008881 = 0).

Non-finite input fails closed to 0 in both TS functions. Interpolated ONLY
in `displaySource` through module-scope `toothHelpers`: `reliefTooth(uv,
thickness) = thickness · (1 + DECAL_RELIEF_TOOTH_WEIGHT ·
toothVisibility(thickness) · (paper.g − 0.5))` wraps the four emboss taps
(l, r, b, t) in both emboss arms; the centre `c` stays the raw
`texture(uRelief, uv).x`, and `reliefTooth(uv, 0) = 0` exactly. The colour
reads go through the same gate: `paperColourVis(paper, base, vis)` (vis
multiplies the paper tint) with `paperColour(paper, base)` as the vis = 1.0
delegate for bare paper; display granulation is gated by `granGate`
(layer arm takes the MAX of the `uRelief` / `uLayerRelief` visibilities —
`reliefAt` is not yet in scope before `layerMix`); study tint gates the same
way. Law 3 (quick 261221-vac): the Solid surface emboss is relative —
`solidSurf` returns `amp * h * uSolidReliefUnits * (1.0 + uSolidPaperDepth
* toothVisibility(thickness) * (tooth − 0.5))` — so the paper tooth can
never out-shout the paint's own relief. `reliefFS` and `decalReliefFS` carry
no tooth term (pure deposits). Law 4: manual Replace only — `const replace =
P.reliefReplace`; the per-dab drive is retired. Documented limits:
bristle-solid and bristle-solid-paint are pressure-invariant by shipped law
(calibrated, not used for the light/accumulation rows); watercolor and Pen 1B
keep the raw gate; the layer granulation gate uses the max proxy; if the
0.4 paper-weight fails dominance, `SOLID_PAPER_RELIEF_WEIGHT` is the law-3
fallback lever; the probe's ink-parity bundle is stale and out of scope.

## The 16-texture-unit budget (paint regression, 67-UAT-2)

A fragment shader S using more than `MAX_TEXTURE_IMAGE_UNITS` (16) samplers
fails at LINK — `GL.program` throws inside `Engine.drawDisplay` on the first
live stroke and the paint render loop dies (strokes still recorded, nothing
renders — the 2026-12-19 "I cannot paint anymore" regression). The four
display variants carry: `displayFS` 11, `displayLayerFS` 15,
`displaySurfaceFS` 12, `displaySurfaceLayerFS` 16. The surface+layer variant
is the one that omits `uDecalNormal` (`const decalNormalDetail = !(layer &&
surface)`): it is live-only and a live engine carries no decal normal
(deposits are bake-only) — keeping its sampler took the program to 17 and
broke the first live Medium stroke (`solidPick` is true once a marker is on
the sheet, so EVERY later live stroke draws through it). `decalNormal.test.ts`
pins the four counts ≤ 16. Any new sampler in a display variant MUST bump a
count down or live in a variant that can afford it — never add a 17th.

## Seams and files

| Concern | File |
| --- | --- |
| Decal relief constants + CPU deposit mirror | `packages/efx-watercolor/src/playground/decalRelief.ts` (`DECAL_NORMAL_GAIN 0.7`, `DECAL_SHADE_GAIN 8`, `DECAL_RELIEF_TOOTH_WEIGHT 0.25`, `DECAL_RELIEF_PAPER_HEIGHT_MID 0.5`, `decalReliefDeposit`, `depositDecalReliefIntoField`; display tooth calibration consumed by shaders.ts) |
| Shaders | `shaders.ts` (`TOOTH_GATE_GLSL` / `toothHelpers` / `reliefTooth` / `paperColourVis` / `paperColour` / `granGate` / `uToothFilmRef` (display only), paper-free `SOLID_HEIGHT`, relative `solidSurf`, `reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade`, mode 5 `reliefShade`, `decalNormalDetail`) |
| Engine deposits + shade capture | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` target lifecycle, `exportCanvas('reliefShade')`, `reliefDig`, `bristleReliefErode`, `toothFilmRef` from `filmReferenceFor(b.id)` in `setBrush` + `drawDisplay` bind) |
| Tooth gate TS twin | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility(thickness, filmRef)`, `TOOTH_BURIAL_FRACTION` 0.5, `TOOTH_BURIAL_THICKNESS` 0.008, `MEDIUM_FILM_REFERENCE`, `filmReferenceFor`) |
| Adapter seams | `adapter/engineAdapter.ts` (`depositDecalRelief`, `depositDecalNormal`, `captureReliefShadeFrame`) |
| Bake photo hook / shade arg | `packages/efx-watercolor/src/bake/aquarelleBake.ts` (`depositPhotoRelief`, `compositePhotoPlacements(..., coverage, reliefShade)`, `poseFrame` nulls both) |
| App relief raster + normal re-orient | `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` |
| App relief URLs / AO loader / deposit seam | `roto/physicsPaintDecalReliefBake.ts` (`resolveDecalHeightUrl`, `resolveDecalNormalUrl`, `resolveDecalAoUrl`, `createDecalOcclusionImageLoader`, `createDecalReliefDepositor`, `createDecalReliefDepositSeam`) |
| Fold + compositor | `roto/physicsPaintPhotoPlacementBake.ts` (`shadeStampBytes`, `combinePhotoUnderSheetPixels`, `combinePhotoByCoveragePixels`, `createAquarellePhotoCompositor`, `compositePhotoPlacements` wiring, `resolveOcclusionImage`) |
| Ghost relief preview (CPU port + cache) | `roto/physicsPaintDecalReliefPreview.ts` (`decalReliefShadeRaster`, `renderDecalReliefPreviewPixels`), `view/physicsPaintDecalReliefPreview.ts` (`getDecalReliefPreviewCanvas`, `drawDecalReliefGhostPreview`, `decalReliefPreviewVersion`) |
| Relief depth UI/wiring | `PhysicsPaintPhotoReferenceDialog.tsx` (Compositing row), `view/physicsPaintPhotoReferenceController.ts`, `stores/efxPaintStore.ts` (`setPhotoReferenceReliefDepth`), `view/aquarelleRecordState.ts` (forward), `physicsPaintRotoScriptSchema.ts`, `scriptTimelineCodec.ts` (v10 `reliefDepth`, v12 grade) |
| Bakes / Play wiring | `roto/physicsPaintRotoPlayScriptController.ts` (`resolveOcclusionImage`, `depositPhotoRelief` in Play + Apply bakes) |

## Gates

- `pnpm --dir packages/efx-watercolor exec vitest run src/playground/decalRelief.test.ts src/playground/decalReliefEngine.test.ts src/playground/decalNormal.test.ts src/playground/toothGate.test.ts src/playground/relief.test.ts src/playground/emboss.test.ts src/bake/aquarelleBake.photoEvent.test.ts`
- `pnpm --dir app exec vitest run src/components/physic-paint/roto/physicsPaintDecalRelief.test.ts src/components/physic-paint/roto/physicsPaintDecalReliefBake.test.ts src/components/physic-paint/roto/physicsPaintDecalReliefPreview.test.ts src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts`
- after package `src` edits: rebuild (`pnpm --dir packages/efx-watercolor run build`)
- any sampler addition: the `decalNormal.test.ts` 16-unit budget pin must still pass (counts 11 / 15 / 12 / 16)
- tooth-burial probe gate: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (film distribution + tooth quantiles, paper-free paperCorr, dominance paint/paper gradient ratio, seed-toggle emboss + colour rows, colour bands, fallback rows, light pressure row, repeat 1/2/4/8 rows, `calibrationError <= 0.01` per response) plus neutral-identity run + `compare.mjs neutral-identity` PASS
- live UAT row naming the surface (live / committed / re-render), with a decal that has a Height map, at depth 100 % and depth 0
