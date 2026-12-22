---
name: efx-paint-decal-relief
description: EFX paint decal relief (Phase 67 / 67-UAT-2 + quick 261222-fhh relief grain leveling) — the photo placement's Relief depth (reliefDepth on the track + the placement event, Height-map relief deposit into the engine's R16F thickness field), the decal normal-detail target (RG16F, depositDecalNormal, reorientDecalNormalRaster, decalNormalFS, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN / nShade), the occlusion AO map (resolveDecalAoUrl, createDecalOcclusionImageLoader, DECAL_STAMP_AO), the linear-light decal stamp fold (captureReliefShadeFrame / exportCanvas('reliefShade') mode 5, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_SATURATION, presence mask, crest glint), the shared thickness-gated display tooth law (TOOTH_GATE_GLSL: toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS 0.008; interpolated only in displaySource via toothHelpers / reliefTooth), the relief grain leveling laws (Law 1: MEDIUM_BURIAL_THICKNESS per-response burial table + burialThickFor, RGBA16F marker B lane, visRelief / visColorFn / paintedWeight / evalBase, SOLID_HEIGHT burial under ONE uBurialOn gate; Law 2: LEVEL_BASE 0.85 / REPLACE_KEEP_BASE 0.92, levelRadiusPx frozen per stroke, uLevelActive in strokeLayerReliefFS, liveReliefEq on unit 7, bristleReliefUnifiedFS MRT + unifiedFBO, reliefStart / reliefRead / strokeFilm / strokeFilmRead, uReliefRead never the draw target, tooth-burial v3 probe), relief erosion (64 / 67-02: Cmd+drag reliefDig, negative-uAmount dig, erode only, no paint), the ghost decal-relief preview (drawDecalReliefGhostPreview, getDecalReliefPreviewCanvas, decalReliefShadeRaster, decalReliefPreviewVersion), and the 16-texture-unit display budget (decalNormalDetail drops uDecalNormal on the live surface+layer display; no variant may exceed MAX_TEXTURE_IMAGE_UNITS). Keywords: decal relief, Relief depth, reliefDepth, Height map, Normal map, AO, occlusion, micro-shadows, relief shade, reliefShade, shadeStampBytes, DECAL_STAMP_LIGHT, DECAL_STAMP_AO, DECAL_STAMP_SATURATION, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, depositDecalRelief, depositDecalNormal, decalReliefFS, decalNormalFS, captureReliefShadeFrame, tooth gate, toothGate, toothVisibility, TOOTH_BURIAL_THICKNESS, reliefTooth, paper grain, relief grain leveling, relief leveling, MEDIUM_BURIAL_THICKNESS, burialThickFor, LEGACY_BURIAL_THICKNESS, visRelief, visColorFn, paintedWeight, evalBase, LEVEL_BASE, REPLACE_KEEP_BASE, levelRadiusPx, uBurialOn, uBurialThick, uLevelActive, uLevelBase, uKeepBase, uLevelRadiusPx, uMarkerBurial, uSolidLiveBurial, uSolidBurialThick, uHasReliefRead, SOLID_HEIGHT, liveReliefEq, reliefStart, reliefRead, strokeFilm, strokeFilmRead, bristleReliefUnifiedFS, unifiedFBO, uCoverTarget, uStrokeFilmRead, uReliefRead, tooth-burial, relief erode, relief dig, reliefDig, Cmd+drag, ghost relief preview, texture unit budget, MAX_TEXTURE_IMAGE_UNITS, sampler budget, 67-UAT-2. Load before touching decal relief depth, the bake decal relief deposit, decal normal/AO maps, the relief-shade fold, the ghost relief preview, relief erosion, the tooth gate, relief grain leveling, or any display shader sampler list.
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

## The shared thickness-gated display tooth law (67-07, 261220-gs6)

ONE GLSL helper (`TOOTH_GATE_GLSL` in `shaders.ts`): the calibration
constants `DECAL_RELIEF_TOOTH_WEIGHT` (0.25), `DECAL_RELIEF_PAPER_HEIGHT_MID`
(0.5) and `TOOTH_BURIAL_THICKNESS` (0.008 raw relief units), plus
`toothGate(above) = 1 − smoothstep(0, 1, above)` and
`toothVisibility(thickness) = toothGate(clamp(thickness / TOOTH_BURIAL_THICKNESS, 0, 1))` —
full paper tooth at thickness 0 (bare paper), exactly zero at and above
0.008 (the measured solid-film p99 0.008881; the median 0.006397 keeps
≈0.10 of the tooth). It is interpolated ONLY in `displaySource`, through
module-scope `toothHelpers`: `reliefTooth(uv, thickness) = thickness · (1 +
DECAL_RELIEF_TOOTH_WEIGHT · toothVisibility(thickness) · (paper.g − 0.5))`
wraps the four emboss taps (l, r, b, t) in both emboss arms; the centre `c`
stays the raw `texture(uRelief, uv).x`, and `reliefTooth(uv, 0) = 0` exactly.
`reliefFS` and `decalReliefFS` no longer carry the snippet (pure deposits);
the Solid surface tooth reads the same `toothVisibility(thickness)` with no
floor. TS twin: `toothGate` / `toothVisibility` / `TOOTH_BURIAL_THICKNESS`
in `toothGate.ts` (the `aboveComposite` coverage gate is removed).

## Relief grain leveling — the Medium burial and equalization laws (quick 261222-fhh)

**Law 1 — the Medium burial-thickness table.** `MEDIUM_BURIAL_THICKNESS`
(`toothGate.ts`, frozen): `bristle-round` 0.0173 · `bristle-acrylic` 0.0084 ·
`bristle-impasto-soft` 0.0250 · `bristle-impasto-hard` 0.0250 ·
`bristle-chalk` 0.0172 · `bristle-fiber-soft` 0.0040 · `bristle-solid` 0.0069 ·
`bristle-solid-paint` 0.0068; unknown / non-surface → `LEGACY_BURIAL_THICKNESS`
0.008 via `burialThickFor(id)`. T_bury rides the marker's B lane (`uMarkerBurial`
in `bristleMarkerFS` / `strokeLayerMarkerFS`: `uMarkerBurial · g.alpha`; the
marker is RGBA16F — history pool-0 sixth slot `HALF_FLOAT_RGBA`, `captureWhole`
4 channels, `uploadWhole` gl.RGBA), decoded per texel as
`solidBury = clamp(solidK.z / solidK.x, 0.004, 0.025)`.

**The leveling helpers (`TOOTH_GATE_GLSL` / `TOOTH_LEVEL_GLSL`).**
`visRelief(T, b)` = 1 − smoothstep over `(T − 0.05·b) / max(0.95·b, 1e-5)`
(closes at 1.0·b — tooth height); `visColorFn(T, b)` the same curve from
`0.25·b` over `1.20·b` (closes at 1.45·b — colour paper grain);
`paintedWeight(t, b) = smoothstep(0, 0.50·b, t)` (sampleOldMean tap weight);
`evalBase(tS, tAvgS, cov, repW, lvl, keep)` = `mix(mix(tS, tAvgS,
clamp(lvl·cov, 0, 1)), tAvgS·keep, clamp(repW, 0, 1))`, `LEVEL_BASE = 0.85`,
`REPLACE_KEEP_BASE = 0.92`; `levelRadiusPx(rStart) = clamp(rStart·0.45, 4, 20)`
frozen per stroke (`s.levelRadiusPx`, `beginLevel`). The 9-tap painted-weighted
`sampleOldMean` (0.24 centre / 0.11 axial / 0.08 diagonal) reads the old relief.

**Law 1 — display burial + deposit burial.** Display: `solidSurfC` /
`solidPaint` read `gPaper = visColorFn(T, solidBury)` and
`visC = visRelief(...)` frozen ONCE at the centre texel (8 taps share it);
`paperColourVis` / the centred `paperTint` and the gran block (`gPaperGran`,
TS template — neutral bytes untouched). Deposit: `SOLID_HEIGHT`
(`bristleGatherSource` surface only) encloses ONE `if (uBurialOn > 0.5)` gate —
`buryFromFilm = smoothstep(0.05·b, b, tPrev)` (`uReliefRead` / `uHasReliefRead`),
`buryFromPress = smoothstep(0.65, 0.95, uPressure) · interiorMask`,
`bury = max(...)`, `height = mix(paperH, 0.5, max(rimClean, bury))`;
`uBurialOn = isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0`
(`burialOn()`), `uSolidBurialThick = burialThickFor(id)`.

**Law 2 — the layer path.** `levelActive = reliefAmount >= 0 && burialOn()`
removes the per-dab `bristleReliefErode`; `strokeLayerReliefFS` evaluates
`evalBase` on both arms behind `uLevelActive` (uniforms `uBurialThick,
uLevelBase, uKeepBase, uLevelRadiusPx, uLevelActive`; `uMarker` on unit 3)
through the shared `bindStrokeLayerRelief`; the live equalized field
`liveReliefEq` (`refreshLiveReliefEq`, scissored) binds on unit 7 (the `uRelief`
slot) for the surface-layer display program ONLY — the 16-unit sampler budget
stands, no 17th sampler; merge pass 4 `strokeLayerMarkerFS` writes the B lane
through `uSolidLiveBurial`.

**Law 2 — the direct path (unified MRT).** `beginLevel` snapshots `relief` →
`reliefStart` and zeroes the previous direct stroke's `strokeFilm` bbox; per dab
the stamp blits `relief → reliefRead` and `strokeFilm → strokeFilmRead` over the
dab rect BEFORE the ink pass, then ONE no-blend MRT draw of
`bristleReliefUnifiedFS` (helper `bristleReliefUnifiedSource`; base + four
surface permutations) into `unifiedFBO` (attachment 0 = `relief.tex[0]`, 1 =
`strokeFilm.tex[0]`): `target = a * uCoverTarget * g.alpha`, `dBase =
evalBase(tS, tAvgS, newCov, newRepW, uLevelBase, uKeepBase) − evalBase(tS,
tAvgS, prevCov, prevRepW, ...)` (never reads `tCur` — ∂dBase/∂tCur === 0),
`oRelief = max(0, tCur + dBase + uAmount·a)`, `oStrokeFilm = (newCov, newRepW)`.
Units 5/6/7 = `uStrokeFilmRead` / `uReliefStart` / `uMarker`; unit 13
`uReliefRead` binds: layer+burial → `liveReliefEq`, direct → `reliefRead`,
else `reliefRead` — NEVER the relief draw target (Chrome's static feedback
check drops the draw when `uReliefRead` aliases the target). Transient targets
`reliefStart`, `reliefRead`, `strokeFilm`, `strokeFilmRead`, `liveReliefEq`
join `docTargets()` (resize / dispose / wipe for free). Probe gate:
`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
--scenario tooth-burial` (v3 rows 1-7) + `compare.mjs neutral-identity` PASS.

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
| Relief grain leveling (261222-fhh) | `toothGate.ts` (`MEDIUM_BURIAL_THICKNESS`, `LEGACY_BURIAL_THICKNESS` 0.008, `burialThickFor`, `LEVEL_BASE` 0.85, `REPLACE_KEEP_BASE` 0.92, `LEVEL_RADIUS_FACTOR` 0.45 / `_MIN_PX` 4 / `_MAX_PX` 20, `levelRadiusPx`, `evalBase` + `visRelief` / `visColorFn` / `paintedWeight` TS twins), `shaders.ts` (`TOOTH_LEVEL_GLSL`, `sampleOldMeanGLSL`, `bristleReliefUnifiedSource` / `bristleReliefUnifiedFS` + four surface permutations, `SOLID_HEIGHT` burial, `uBurialOn`, `uLevelActive`, `strokeLayerReliefFS`, `strokeLayerMarkerFS` B lane), `Engine.ts` (marker RGBA16F B lane, `liveReliefEq`, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`, `unifiedFBO`, `bindStrokeLayerRelief`, `bindGather` unit 13 `uReliefRead`, `refreshLiveReliefEq`, `directLevelActive`), tests `toothGate.test.ts`, `relief.test.ts`, `solidMarker.test.ts`, `scattering.test.ts`; probe scene `tooth-burial` (v3 rows 1-7) |
| Shaders | `shaders.ts` (`TOOTH_GATE_GLSL` / `toothHelpers` / `reliefTooth` (display only), `reliefFS`, `decalReliefFS`, `decalNormalFS`, the display emboss block `uDecalNormal` / `uDecalNormalOn` / `nShade`, mode 5 `reliefShade`, `decalNormalDetail`) |
| Engine deposits + shade capture | `Engine.ts` (`depositDecalRelief`, `depositDecalNormal`, `decalNormal` target lifecycle, `exportCanvas('reliefShade')`, `reliefDig`, `bristleReliefErode`) |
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
- relief grain leveling: `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial --scenario tooth-burial` (v3 rows 1-7) + `node packages/efx-watercolor/probe/medium-engine/compare.mjs neutral-identity` PASS; pins in `toothGate.test.ts` (burial table, constants, helper literals, TS twins), `relief.test.ts` (Law 2 layer + direct path), `solidMarker.test.ts` (burial gate, RGBA16F marker, binds), `scattering.test.ts` / `coverageLifecycle.test.ts` / `underlayPickup.test.ts` (targets, docTargets order, 21 allocations)
- live UAT row naming the surface (live / committed / re-render), with a decal that has a Height map, at depth 100 % and depth 0
