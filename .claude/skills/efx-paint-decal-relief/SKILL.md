---
name: efx-paint-decal-relief
description: EFX paint decal relief (Phase 67 / 67-UAT-2) — the photo placement's Relief depth (reliefDepth on the track + the placement event, Height-map relief deposit into the engine's R16F thickness field), the decal normal-detail target (RG16F, depositDecalNormal, reorientDecalNormalRaster, decalNormalFS, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN / nShade), the occlusion AO map (resolveDecalAoUrl, createDecalOcclusionImageLoader, DECAL_STAMP_AO), the linear-light decal stamp fold (captureReliefShadeFrame / exportCanvas('reliefShade') mode 5, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_SATURATION, presence mask, crest glint), the shared thickness-gated tooth law (TOOTH_GATE_GLSL: toothGate, toothVisibility, TOOTH_BURIAL_FRACTION 0.5, MEDIUM_FILM_REFERENCE per-response film table, filmReferenceFor, uToothFilmRef, the legacy raw TOOTH_BURIAL_THICKNESS 0.008 fallback; interpolated in displaySource via toothHelpers / reliefTooth AND in the surface gather's deposit-side burial — SOLID_HEIGHT, solidBuried = 1 − toothVisibility(uReliefSnap), the pre-stroke reliefSnap thickness snapshot, bindGather unit 13), the colour-channel tooth gate (paperColourVis: uTexture lit-relief / mottle / fleck scaled by toothVisibility, paperColour delegates at 1.0), the probe scene tooth-burial (repeat rows: paperCorr / paperSlope / paperModulation per stroke count), relief erosion (64 / 67-02: Cmd+drag reliefDig, negative-uAmount dig, erode only, no paint), the ghost decal-relief preview (drawDecalReliefGhostPreview, getDecalReliefPreviewCanvas, decalReliefShadeRaster, decalReliefPreviewVersion), and the 16-texture-unit display budget (decalNormalDetail drops uDecalNormal on the live surface+layer display; no variant may exceed MAX_TEXTURE_IMAGE_UNITS). Keywords: decal relief, Relief depth, reliefDepth, Height map, Normal map, AO, occlusion, micro-shadows, relief shade, reliefShade, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_AO, DECAL_STAMP_SATURATION, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, depositDecalRelief, depositDecalNormal, decalReliefFS, decalNormalFS, captureReliefShadeFrame, tooth gate, toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS, TOOTH_BURIAL_FRACTION, MEDIUM_FILM_REFERENCE, filmReferenceFor, uToothFilmRef, paperColourVis, normalized film, tooth-burial, reliefTooth, paper grain, relief erode, relief dig, reliefDig, Cmd+drag, ghost relief preview, texture unit budget, MAX_TEXTURE_IMAGE_UNITS, sampler budget, 67-UAT-2. Load before touching decal relief depth, the bake decal relief deposit, decal normal/AO maps, the relief-shade fold, the ghost relief preview, relief erosion, the tooth gate, or any display shader sampler list.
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
paper tooth is thickness-gated on the display (see the tooth law below).
For the eight Medium surface responses the surface gather's OWN paper-height
threshold is buried by the accumulated thickness (deposit-side burial,
261221-om0 UAT: several strokes bury the paper grain — see the tooth law),
so the deposited thickness field fills the paper valleys instead of growing
paper-shaped relief. The same thickness field then feeds `displayFS`'s emboss
block — see `Skill("efx-paint-emboss-light")`.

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

## The shared thickness-gated display tooth law (67-07, 261220-gs6, 261221-om0)

ONE GLSL helper (`TOOTH_GATE_GLSL` in `shaders.ts`): the calibration
constants `DECAL_RELIEF_TOOTH_WEIGHT` (0.25), `DECAL_RELIEF_PAPER_HEIGHT_MID`
(0.5), `TOOTH_BURIAL_THICKNESS` (0.008 raw relief units — the legacy fallback)
and `TOOTH_BURIAL_FRACTION` (0.5), the uniform `uToothFilmRef`, and
`toothGate(above) = 1 − smoothstep(0, 1, above)`.

**The normalized medium film (261221-om0 — the current law for the eight
Medium surface responses).** Thickness reads on a 0..1+ film scale per
response:

    film                               = thickness / MEDIUM_FILM_REFERENCE[responseId]   (1 = a full film)
    toothVisibility(thickness, filmRef) = toothGate(clamp01(thickness / filmRef / TOOTH_BURIAL_FRACTION))²

`TOOTH_BURIAL_FRACTION = 0.5`: full tooth at film 0 (bare paper), hard
attenuation through film 0.3–0.4 (0.12 / 0.01), exactly zero at film ≥ 0.5
(half a full film buries the grain — the squared gate, UAT-2 2026-12-21). `MEDIUM_FILM_REFERENCE` is
a frozen per-response constant table in `toothGate.ts` (not a UI row / no
canonical param), calibrated from the probe scene `tooth-burial`'s measured
`filmDistribution.reliefPeak` (round4 within the 5 % guard):

| response | reference (raw R16F relief) |
| --- | --- |
| bristle-round | 0.05 |
| bristle-acrylic | 0.0246 |
| bristle-impasto-soft | 0.0959 |
| bristle-impasto-hard | 0.0813 |
| bristle-chalk | 0.0499 |
| bristle-fiber-soft | 0.006 |
| bristle-solid | 0.0293 |
| bristle-solid-paint | 0.0293 |

A response WITHOUT an entry (Pen 1B, watercolor, unknown ids) keeps the legacy
raw gate `toothGate(clamp01(thickness / TOOTH_BURIAL_THICKNESS))` — the GLSL
branch `if (uToothFilmRef > 0.0) return toothGate(clamp(thickness /
uToothFilmRef / TOOTH_BURIAL_FRACTION, 0.0, 1.0));` sits BEFORE the unchanged
legacy return. `filmReferenceFor(responseId)` returns the table value when it
is finite > 0, else 0; `Engine.setBrush` stores `this.toothFilmRef =
filmReferenceFor(b.id)` and `Engine.drawDisplay` binds `uToothFilmRef` on
every display draw (0 = the raw gate). TS twin: `toothGate` /
`toothVisibility(thickness, filmRef = 0)` / `filmReferenceFor` /
`MEDIUM_FILM_REFERENCE` + `TOOTH_BURIAL_FRACTION` in `toothGate.ts` (the
`aboveComposite` coverage gate is removed). bristle-fiber-soft's landing bag
carries Emboss 0 (no thickness deposit) — its reference is measured at the
UI row-1 emboss.

**Both emboss arms and the colour channel read the one gate.** The snippet is
interpolated in TWO places: `displaySource`, through module-scope
`toothHelpers` (`reliefTooth(uv, thickness) = thickness · (1 +
DECAL_RELIEF_TOOTH_WEIGHT · toothVisibility(thickness) · (paper.g − 0.5))`
wraps the four emboss taps (l, r, b, t) in both emboss arms; the centre `c`
stays the raw `texture(uRelief, uv).x`, and `reliefTooth(uv, 0) = 0`
exactly; the Solid surface tooth (`solidSurf`'s tooth term) reads the same
`toothVisibility(thickness)` with no floor) AND the surface gather
(`SOLID_GATHER_UNIFORMS` — see deposit-side burial below). `reliefFS` and
`decalReliefFS` never carry the snippet (pure deposits). The colour channel
follows the
same gate: `paperColourVis(paper, base, vis)` is the `paperColour` body with
`float tex = uTexture * vis;` on the lit-relief / mottle term and the fleck
term; `displaySource` calls `paperColourVis(paper, uMode == 3 ? vec3(1.0) :
uPaperTint, toothVisibility(${reliefAt('uv')}))`; `paperColour(paper, base)`
delegates `return paperColourVis(paper, base, 1.0);` so `paperSwatchFS` /
`paperSheetFS` stay byte-identical. Thick paint reads as pure paint (no
paper texture in the colour — the paper TINT base stays), and a thin feathered
/ sketched edge lifts the tooth automatically (the local film falls to 0 at
the footprint rim).

**Deposit-side burial — the surface gather (261221-om0 UAT, 2026-12-21).**
The artist: "When I paint several strokes on the same spot, the paint is
cumulative and the height grow then the paper should fade off!" — and "the
relief on paint with the paper is higher than the paper bump!" The display
gate alone could not fix it: the surface gather's coverage threshold reads
the real paper height (`SOLID_HEIGHT`: `solidTooth` from `uPaper.g` feeds
`threshold = uGrain·(1 − height) − 0.25 + featherShift`), so every stroke
deposited thickness modulated by the paper layout and that modulation grew
with the stroke count. The study's `placeDab` burial law was never ported;
now it is, on the SAME normalized film gate:

    solidBuried = 1.0 − toothVisibility(texture(uReliefSnap, uv).x)      (0 = bare paper → old gate)
    height      = mix(mix(solidTooth, 0.5, solidBuried), 0.5, rimClean)  (0.5 = neutral threshold)

`uReliefSnap` (sampler unit 13, bound in `bindGather`) is a transient R16F
`reliefSnap` target (`Engine.allocateTargets`, wiped by `docTargets`, never
in undo history) that `beginBristles` blits from `this.relief` at the stroke
start for a surface response — the NINTH `isSurfaceBristleResponse` site.
`bindGather` also binds `uToothFilmRef` (`this.toothFilmRef` from `setBrush`
→ `filmReferenceFor`). Thickness 0 → `toothVisibility` 1 → `solidBuried` 0 →
the first stroke on bare paper is byte-identical. Once covered, `solidBuried`
→ 1 already at film ≥ 0.5 (`TOOTH_BURIAL_FRACTION`), the threshold becomes
paper-independent and the stroke fills the valleys. Deterministic under
replay / bake (the snapshot is the replayed prior strokes' relief). Non-surface
gathers (neutral / extended: watercolor, Pen 1B) are byte-identical — the
snippet and `uReliefSnap` exist only in `SOLID_GATHER_UNIFORMS` (surface
branch). Layer strokes (`layerStrokeActive`) still snapshot the committed
sheet `relief` (pre-stroke) — accepted per-stroke snapshot semantics.

**Display granulation follows the same gate (261221-om0 UAT-3, 2026-12-21).**
The display's `gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2` (pigment
settling into the paper valleys — a paper.g modulation of the film absorbance
`a, b, scatter *= k`) carries a `* toothVisibility(granGate)` factor:
`reliefAt('uv')` on the sheet arm, `max(texture(uRelief, uv).x,
texture(uLayerRelief, uv).x)` on the layer arm (`layerAeff` /
`layerReplaceW` are declared by `layerMix`, after `k`). Thick paint reads pure
pigment at every height; thin paint keeps the full granulation; watercolor
(relief 0 → `toothVisibility` 1) is byte-identical. The bake-side
`FILM_PRESENCE` snippet keeps the ungated literal (its programs declare no
relief sampler).

**Documented limits (261221-om0).**
- The app `paperPass` (`app/src/lib/paperPass.ts`, the editor flattened
  raster valley/peak tile) cannot read the thickness field — the Studio live
  display is the contract; the watercolor sheet is skipped by
  `shouldApplyPaperPass` (unchanged, no code change).
- One scalar `uToothFilmRef` follows the current/last brush: a sheet mixing
  responses uses the last `setBrush` response's reference for every texel.
- The surface study `paperTint` paper-height tint (`0.035 * solidTooth(uv)`)
  is gated by the same `toothVisibility` as the emboss and `paperColourVis`
  (261221-om0 UAT row 2: thick paint reads pure paint; the 0.976 support
  base stays; thin paint keeps the grain).
- Deposit-side burial (261221-om0 UAT): `reliefSnap` is a per-stroke snapshot
  taken in `beginBristles` (`relief` → `reliefSnap`, surface responses only;
  transient, wiped by `docTargets`, never in undo history). A layer stroke
  (`layerStrokeActive`) still snapshots the committed sheet thickness
  (pre-stroke) while it accumulates its own in `layerRelief` — accepted
  per-stroke snapshot semantics. Paper-shaped thickness deposited by the
  FIRST stroke stays in the field (the fix arrests its growth; it does not
  erase what is already there) — the probe repeat row still measures a
  residual `paperCorr` (~0.13 at 8 strokes vs ~0.45 before) that no longer
  scales the thickness modulation with the stroke count.

**Probe evidence (quick 261221-om0).** Scene `tooth-burial` (default brush
`bristle-solid`, sheet 1024; `--brush <id>` per response; `--gate
tooth-burial --scenario tooth-burial`): Phase A paints ONE landing-bag stroke,
records `filmDistribution.reliefPeak` and toggles the paper seed
(`getPaperSeed` / `setPaperSeed(seed + 1)`) on `exportCanvas('reliefShade')`
— buried interior 0 differing bytes, thin rim > 0; Phase B deposits four decal
bands (`depositDecalRelief`) and diffs `exportCanvas('paper', true)` vs
`('paper', false)` (bare/thin differ, half/thick identical) plus the legacy
fallback rows (`round`, filmRef 0: 0.004 differs at tooth 0.5, 0.008
identical). The UAT fix (several strokes bury the grain) adds the `repeat`
rows — `TOOTH_BURIAL_REPEAT_COUNTS = [1, 2, 4, 8]` strokes re-painted on the
same box, `toothBurialFilmShape` on the relief field: `texels`,
`coveredTexels`, `meanThickness`, `peakThickness`, `thicknessStd`,
`paperCorr`, `paperSlope`, `paperModulation`, `belowBurialFraction`,
`meanToothVisibility`, `gradient`. Pre-fix the paper modulation scaled with
the stroke count (paperSlope ×7.7, paperCorr ~0.45 flat); post-fix stroke 1 is
identical to the pre-fix row, and stroke 8 holds paperSlope ×2.0 and
paperCorr ~0.13 (see the probe JSON `/tmp/medium-engine/tooth-burial.json`).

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
| Tooth gate TS twin (261221-om0) | `packages/efx-watercolor/src/playground/toothGate.ts` (`toothGate`, `toothVisibility(thickness, filmRef = 0)`, `TOOTH_BURIAL_THICKNESS 0.008` legacy fallback, `TOOTH_BURIAL_FRACTION 0.5`, `MEDIUM_FILM_REFERENCE` 8 calibrated response references, `filmReferenceFor`) |
| Shaders | `shaders.ts` (`TOOTH_GATE_GLSL` / `toothHelpers` / `reliefTooth` (display) + the surface gather's deposit-side burial (`SOLID_GATHER_UNIFORMS` interpolates `TOOTH_GATE_GLSL`; `SOLID_HEIGHT` reads `uReliefSnap`; `uniform sampler2D uReliefSnap`) / `uToothFilmRef`, `paperColourVis` (the `paperColour` body with `tex = uTexture * vis`; `paperColour` delegates at 1.0), `displaySource` paper call `paperColourVis(paper, base, toothVisibility(relief))`, `reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade`, mode 5 `reliefShade`, `decalNormalDetail`) |
| Engine deposits + shade capture | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` target lifecycle, `exportCanvas('reliefShade')`, `reliefDig`, `bristleReliefErode`, `toothFilmRef` set in `setBrush` via `filmReferenceFor(b.id)` and bound as `uToothFilmRef` in `drawDisplay` and `bindGather`; the transient `reliefSnap` R16F target — allocated in `allocateTargets`, wiped by `docTargets`, blitted from `relief` in `beginBristles` for a surface response, bound on gather unit 13 as `uReliefSnap`) |
| Probe scene (261221-om0) | `packages/efx-watercolor/probe/medium-engine/probe.ts` (`tooth-burial` scene: landing-bag `filmDistribution.reliefPeak`, seed-toggle buried/thin-rim proof, colour bands, legacy fallback rows, the `repeat` rows 1/2/4/8 strokes (`toothBurialFilmShape`: `paperCorr`, `paperSlope`, `paperModulation`, `gradient`); `run.mjs` / `compare.mjs` / `harness.test.ts` registration) |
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
- tooth-burial probe (261221-om0): `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (add `--brush <responseId>` per response) writes `/tmp/medium-engine/tooth-burial.json`; a recalibration must assert
  `\|MEDIUM_FILM_REFERENCE[id] − reliefPeak\| / reliefPeak ≤ 0.05`, `buriedInteriorDifferingBytes === 0`, `thinRimDifferingBytes > 0`, colour rows bare/tooth-1 diff > 0, half/thick tooth 0 diff 0, fallback `round` rows (0.004 differs, 0.008 identical)
- neutral-identity compare after any shader edit: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity && node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` prints `RESULT: PASS — all 12 fields equal`
- full package gate: `pnpm --dir packages/efx-watercolor run check` and `pnpm --dir packages/efx-watercolor exec vitest run`; app: `pnpm --dir app exec vitest run` and `pnpm --dir app exec tsc --noEmit`
- live UAT row naming the surface (live / committed / re-render), with a decal that has a Height map, at depth 100 % and depth 0
