---
phase: 67-decal-relief-paper-grain
verified: 2026-12-19T11:54:00Z
status: human_needed
score: 17/22 must-haves verified
covered_files:
  - .planning/phases/67-decal-relief-paper-grain/67-01-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-01-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-02-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-02-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-03-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-03-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-04-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-04-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-05-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-05-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-06-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-06-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-07-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-07-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-08-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-08-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-09-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-09-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-10-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-10-SUMMARY.md
  - .planning/phases/67-decal-relief-paper-grain/67-11-PLAN.md
  - .planning/phases/67-decal-relief-paper-grain/67-11-SUMMARY.md
  - app/src/components/physic-paint/PhysicsPaintStudio.tsx
  - app/src/components/physic-paint/engine/aquarelleEnginePort.ts
  - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
  - app/src/components/physic-paint/physicsPaintStudio.css
  - app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts
  - app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
  - app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx
  - app/src/components/physic-paint/view/aquarelleRecordState.ts
  - app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts
  - app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts
  - app/src/efx-paint/document/efxPaintDocument.ts
  - app/src/efx-paint/document/efxPaintDocumentParsers.ts
  - app/src/efx-paint/document/efxPaintDocumentRevision.ts
  - app/src/stores/efxPaintStore.ts
  - app/src/testUtils/packageFixture.ts
  - app/vite.config.ts
  - packages/efx-watercolor/src/adapter/engineAdapter.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/payload/photoEvent.ts
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/decalRelief.ts
  - packages/efx-watercolor/src/playground/shaders.ts
  - packages/efx-watercolor/src/playground/toothGate.ts
covered_digest: "v4:sha256:55921ba9852dfee529c9b7294d2cccb485fae7ac055b462086ff91790db3416a"
behavior_unverified: 5
overrides_applied: 0
behavior_unverified_items:
  - truth: "SC1 runtime: a painted decal's height deposits into the GPU relief field so Light/emboss shades decal relief and the paper grain together (additive, 1:1 at 100%, gated by the stamp mask)."
    test: "Live UAT: Paint a converted Megascans decal with a Height map at Relief depth 100%, rotate/scale it, turn on a raking Light, then re-paint the same placement at Relief depth 0."
    expected: "The relief shows the decal height mixed with the paper tooth; Relief depth 0 renders the relief field byte-identical (no relief change)."
    why_human: "vitest has no WebGL2; the rendered field and the byte-exact neutral are GPU-only (source pins + CPU numeric mirror only)."
  - truth: "SC2 runtime: relief depth 0 leaves the relief field byte-identical, a source without a height map leaves the field unchanged, the mixture follows the document paper origin/scale, and the mixed relief is deterministic in the Paint inputs."
    test: "Live UAT: compare the relief field before/after a depth-0 Paint and a no-Height-map Paint; re-run the same Paint twice on a shifted paper and compare."
    expected: "No field change for depth 0 or no height map; identical relief for identical source bytes + transform + opacity; the tooth tracks the paper origin/scale."
    why_human: "GPU-rendered byte identity and paper-coupled sampling only exist in a live engine."
  - truth: "SC3 runtime: the rendered paper-tooth gate gives full grain where thin/semi-transparent, zero where opaque or stacked, exact neutral at full coverage, through one law shared by brush and decal deposits."
    test: "Live UAT: paint a thin semi-transparent wash, a fresh opaque stroke and stacked opaque strokes; paint a decal at partial opacity vs 100%."
    expected: "Full paper grain where thin/semi-transparent; zero grain where opaque/stacked; the same gate for brush and decal."
    why_human: "Rendered smoothstep gate behaviour is GPU-only; the TS twin and shader text are pinned but the pixels are not."
  - truth: "SC4 runtime: brush relief legibility on rendered pixels — crests lift above the unshaded pigment, shadows never crush to black, no 1-texel speckle or pixelization (smoothed normal), and live, committed and re-render agree."
    test: "Live UAT: dark pigment thick stroke with max Emboss and a raking light; compare the live view, the committed frame and a bake/re-render; inspect a thick stroke at 1:1 for speckle."
    expected: "Crests visibly brighter than the unshaded pigment; shadows retain pigment colour (floor); no speckle; live = committed = re-render."
    why_human: "Visual/subjective and runtime; vitest exercises only source pins and numeric mirrors."
  - truth: "SC5 runtime: the Cmd-held stroke digs the relief on the GPU (c clamped at 0, repeated passes converge, deterministic replay, undo restores) and the Light panel renders the physical Lambert raking response; every neutral identity is byte-exact and probe baselines stay valid."
    test: "Live UAT: Cmd+drag on a thick Emboss>0 stroke (and at Emboss 0), repeat the dig, undo; sweep Light elevation grazing vs high; check neutral settings (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0) and the reliefShade export; optionally run the headless-Chrome probe --gate neutral-identity against the stored baselines."
    expected: "The dig removes relief without paint/coverage/wet wake, clamps at 0, Emboss 0 inert, deterministic replay, undo restores; grazing elevation shows strong crest highlight and shadow; neutral identities byte-exact; probe digests unchanged."
    why_human: "GPU arithmetic, undo state and rendered lighting are runtime-only; the probe harness is headless-Chrome browser-driven and baselines were intentionally not re-captured."
human_verification:
  - test: "Live UAT: paint a converted decal with a Height map through Photo Reference Paint at Relief depth 100%, rotate/scale, toggle Light; then Paint again at Relief depth 0 and with a decal that has no Height map."
    expected: "Light/emboss shades the decal relief mixed with the paper tooth; depth 0 leaves the relief field byte-identical; no-Height leaves it unchanged; identical inputs give identical relief and the tooth follows the paper origin/scale."
    why_human: "The rendered relief field and byte-exact neutral identities are GPU-only; vitest has no WebGL2 (source-scan pins + CPU numeric mirror close only at live UAT)."
  - test: "Live UAT: paint thin/semi-transparent washes, a fresh opaque stroke and stacked opaque strokes; paint a decal at partial opacity vs 100%; compare the paper-grain visibility."
    expected: "Full paper grain where thin/semi-transparent, zero where opaque or stacked, exact neutral at full coverage; one gate law for brush and decal."
    why_human: "The rendered tooth gate is GPU-only; the TS twin and shader source are pinned but not executed on a GPU by any test."
  - test: "Live UAT: dark pigment thick stroke + max Emboss + raking Light; compare live view, committed frame and bake/re-render; inspect at 1:1 for speckle."
    expected: "Crests lift above the unshaded pigment (additive glint), shadows never crush to black (0.35 floor), no 1-texel speckle/pixelization, live = committed = re-render."
    why_human: "Visual legibility and live/committed/re-render agreement are runtime pixel behaviour outside vitest."
  - test: "Live UAT: Cmd+drag on a thick Emboss>0 stroke (and at Emboss 0), repeat the dig, undo; sweep the Light panel elevation grazing vs high; check neutral settings and the reliefShade export; optionally run the headless-Chrome probe --gate neutral-identity."
    expected: "The dig erodes relief only (no paint/coverage/wet wake), clamps at c=0, repeated passes converge, Emboss 0 inert, deterministic replay, undo restores; grazing elevation shows strong crest highlight/shadow; all neutral identities byte-exact; probe digests unchanged without re-capture."
    why_human: "GPU field arithmetic, undo state and rendered lighting are runtime-only; the probe is a browser harness and baselines were intentionally not re-captured."
  - test: "Live UAT: open the Photo Reference modal on a converted decal, drag the Relief depth slider in the Compositing accordion, check the disabled/tooltip states, Paint and reopen."
    expected: "The Relief depth row sits after Opacity with a 0-100% slider and % readout; the preview updates live; disabled without a source or for a non-decal source with the unavailable tooltip; Paint records the depth and it persists on reopen."
    why_human: "Visual layout, live slider feedback and the modal flow are live-UAT territory (no UI/CSS contract tests per project rules)."
---

# Phase 67: Relief, Grain & Light Response Verification Report

**Phase Goal:** The relief-and-light upgrade of v2.2.1: a decal's height (the converted `_Height` asset) feeds the key's relief map, mixed with the document's paper tooth (`uPaper.g`) — depth 0 exact neutral — while the paper-tooth term is thickness-gated by what remains transparent above the paper (one shared gate law for brush and decal deposits); the brush relief reads on dark pigments and thick strokes at high Emboss amplitude (additive crest glint, shadow floor, smoothed normal); the Cmd-held relief-only stroke erodes/digs the relief (negative deposit, clamped at c = 0); and the Light panel drives a physical Lambert raking-light response with every existing neutral identity exact.
**Verified:** 2026-12-19T11:54:00Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| #   | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | PROJ-13 · CPU decal relief law: `decalReliefDeposit = max(0, depth·mask·(H + 0.25·toothGate(aboveComposite(mask, cover))·(paperHeight − 0.5)))`, `H = byte/255` linear (no sRGB), `mask = (alpha/255)·clamp01(opacity)`, depth ≤ 0 / non-finite → 0 (exact neutral), additive canvas-order field mirror with RangeError guards | ✓ VERIFIED | `decalRelief.ts:26-180`; `decalRelief.test.ts` 21 pass (gated rows 0.28125 / 0.259765625 / 0.25, depth-0 field byte-identical, additive doubling, RangeError matrix); `toothGate.test.ts` 11 pass |
| 2 | PROJ-13 · GPU `decalReliefFS` mirrors the law at document uv: `mask = t.a·uOpacity`, `above = 1−(1−mask)(1−clamp(uCover.x))`, `c = max(0, uDepth·mask·(t.r + W·toothGate(above)·(uPaper.g − MID)))`, one `o0 = vec4(c)`, constants interpolated via `glslFloat` from `decalRelief.ts`, `TOOTH_GATE_GLSL` interpolated | ✓ VERIFIED | `shaders.ts:107-114` (gate), `157-167` (decalReliefFS); source-scan pins in `decalReliefEngine.test.ts` (11) + `toothGate.test.ts` (11) pass |
| 3 | PROJ-13 · Engine deposit + adapter seam: `programs.decalRelief` registered outside the pinned 23-program literal; `depositDecalRelief(raster,w,h,depth,opacity)` guards non-finite/≤0 depth/opacity + raster dims, row-flips, RGBA8 LINEAR upload, binds uHeight 0 / uPaper 1 / uCover 2, ONE/ONE additive into `this.relief`, disables BLEND, deletes texture, touches only `this.relief`; adapter seam `depositDecalRelief` forwards behind `disposed \|\| !engine`; host `EngineAdapter<P>` untouched | ✓ VERIFIED | `Engine.ts:1157, 2860-2885`; `engineAdapter.ts:322-329` + impl; `decalReliefEngine.test.ts` 11 pass; `engineAdapter.test.ts` 57 pass (8 skip) |
| 4 | PROJ-13 · Production chain: manifest `set.maps.height.path` → assetUrl → fetch + premultiplied ImageBitmap → 67-04 document-resolution raster → adapter deposit; memoized one-decode-per-URL fail-soft loader (never rejects); depositor skips !depthActive/no-height/null-raster, propagates deposit throw; seam no-op when adapter seam absent; `aquarelleBake` awaits `depositPhotoRelief` after strokes/ticks/settle and before `captureFrameWithCoverage` on all 3 paths (delta OFF/legacy, cumulative paintSeedVariation), throw fails the turn; both Play and Apply bake literals pass the seam | ✓ VERIFIED | `physicsPaintDecalReliefBake.ts:40, 88-128`; `physicsPaintDecalRelief.ts:57-117`; `aquarelleBake.ts:1100-1103, 1123-1126, 1316-1337`; `physicsPaintRotoPlayScriptController.ts:2729, 4347`; `physicsPaintDecalReliefBake.test.ts` 17, `aquarelleBake.photoEvent.test.ts` 6 decal rows, `physicsPaintRotoPlayScriptController.decalRelief.test.ts` 2 pins pass |
| 5 | PROJ-13 · Relief consumes only the combined `_Height` asset R (+ A mask); Spec/Gloss/Normal/AO stay carried, not lit | ✓ VERIFIED | `physicsPaintDecalReliefBake.ts:40` reads only `set?.maps.height.path`; raster carries only R+A; grep for spec/gloss/normal/ao in the relief modules returns nothing |
| 6 | PROJ-13/SC2 · Neutral guards + shared mapping: `decalReliefDepthActive` false at reliefDepth 0 / non-finite; rasterizer uses the shared Phase-66 mapping (`zoom = width / projectWidth`, `resolveReferenceDrawPlacement` + `renderReferenceStampPixels`) with null guards; tooth sampled at document uv from the engine's own `uPaper`; paper/depth/opacity never baked into the raster | ✓ VERIFIED | `physicsPaintDecalRelief.ts:29-92`; `physicsPaintDecalRelief.test.ts` pass; source read confirms the shared mapping and the GPU-side tooth/depth/opacity split |
| 7 | PROJ-15 · ONE gate law: single `TOOTH_GATE_GLSL` (`toothGate(above) = 1 − smoothstep(0, 1, above)`) interpolated into BOTH `reliefFS` and `decalReliefFS` (no second copy); TS twin `toothGate.ts` (`toothGate`, `aboveComposite = 1 − (1−m)(1−c)`) imports nothing; constants 0.25 / 0.5 via `glslFloat`; brush input = coverage channel `uCover.x`, decal input = above union; non-finite fail-closed | ✓ VERIFIED | `toothGate.ts` (51 lines); `shaders.ts:107-114`; `toothGate.test.ts` 11 pass; `relief.test.ts` pins the single `${TOOTH_GATE_GLSL}` interpolation in both bodies |
| 8 | PROJ-15 · Brush reliefFS retrofit + Engine binds: `reliefFS` declares uCover/uTooth, adds `tooth = 0.25·toothGate(uCover.x)·(h − 0.5)`, writes `o0 = vec4(uAmount·f·(1.0 + uTooth·tooth))`; `brushRelief` passes tooth=1 via `drawRelief`'s trailing `tooth = 0` default; Lift / reliefErode / reliefDig calls stay byte-identical with tooth 0; `drawRelief` binds uCover unit 2 + uTooth; `depositDecalRelief` binds uCover unit 2; `this.drawRelief(` count stays 5 | ✓ VERIFIED | `shaders.ts:115-148`; `Engine.ts:2860-2885, 4730-4747, 4820-4831`; `relief.test.ts` + `decalReliefEngine.test.ts` pins pass |
| 9 | PROJ-14 · Emboss stride + one display template: four neighbour taps two document texels out (`EMBOSS_STRIDE 2.0`) in both neutral and surface arms; flat field yields n=(0,0,1) and delta exactly 0 (numeric mirror); `displayFS`, `displayLayerFS`, `displaySurfaceFS`, `displaySurfaceLayerFS` emitted from one `displaySource` template with identical literals | ✓ VERIFIED | `shaders.ts:3291-3918` emboss block; `lightResponse.test.ts` 18 pass (source pins + numeric mirrors) |
| 10 | PROJ-14 · Shadow floor: `shade = clamp(1.0 + litDelta·(1.0 − uFlat), EMBOSS_SHADE_FLOOR 0.35, EMBOSS_SHADE_MAX 1.5)`; uFlat 1 → lit delta exactly 0 | ✓ VERIFIED | `shaders.ts:3448-3584`; `lightResponse.test.ts` numeric rows pass |
| 11 | PROJ-14 · Additive crest glint + neutral guards: `crestGlint = specDelta·(1.0 − uFlat)` added as `vec3(crestGlint)` to lit after the hue tint (not capped by 1.5); mode-4 pigment arm keeps shipped lines byte-identical on `shade == 1.0 && crestGlint == 0.0` and derives straight alpha from lit (litMin) otherwise; `litLinear` stays exactly rgb on the neutral condition and uses `fromSRGB(lit)` otherwise | ✓ VERIFIED | `shaders.ts:3720-3869` (guard 3833, `lit += vec3(crestGlint)` 3778); `lightResponse.test.ts` pins + numeric mirrors pass |
| 12 | PROJ-14 · reliefShade export mode 5: R = `floor(128 + (shade−1)·128 + 0.5)/255`, G = `clamp(crestGlint, 0, 1)`, B 0, A 1; out-of-sheet 128/255 red alpha 1; Engine `ExportBackground`/`MODE.reliefShade = 5`; `exportCanvas → readback(false, MODE[background], texture) → drawDisplay` sets uMode; app `AquarelleExportBackground` union mirrors (tsc-enforced) | ✓ VERIFIED | `shaders.ts:3781-3784, 3720`; `Engine.ts:265, 320, 2589, 3453-3456`; `aquarelleEnginePort.ts:38`; `lightResponse.test.ts` pins pass; app tsc exit 0 |
| 13 | PROJ-16 · Cmd-held relief dig source law: first statement of case 'brush' for `s.smoothRelief` runs the reversed dab chain with `digAmount = Math.abs(reliefAmount)` (Emboss 0 inert, no cap), relief-only (no pigment/coverage/water/bristle state); `reliefDig` = wake-free `touch(..., false)` + `drawRelief(-amount)` FUNC_ADD/ONE/ONE + `drawRelief(0)` under gl.MAX clamp then FUNC_ADD restore; footprint/tooth shared with deposit (`reliefFS` untouched); 261128-pfd smoothing law deleted end-to-end; flag chain byte-identical (pointerdown latch, scriptBegin 11th arg, onStrokeEnd, AQTL bit 7, never-open-layer gate); shortcut help 'Erode the relief (no paint)' | ✓ VERIFIED | `Engine.ts:4379-4400, 4820-4831`; `relief.test.ts` 32 pass; grep finds no `reliefSmooth`/`RELIEF_SMOOTH_*`/`reliefScratch`/`ensureReliefScratch`/`reliefSmoothDab`; `physicsPaintShortcutsHelp.ts:47`; shortcutsHelp test pass |
| 14 | PROJ-17 · Physical Lambert law: elevation enters only through L; `DEFAULT_LIGHT` stays {azimuth 125, elevation 75, intensity 2}; grazing raises `|dot(n,L) − L.z|`, high elevation flattens; no gain knob; Light panel ranges 0..360 / 0..90 / 0..4 unchanged | ✓ VERIFIED | `Engine.ts:225`; `shaders.ts` litLinear; `lightResponse.test.ts` numeric contrast rows pass; `RightPanelLightTab.tsx` ranges read |
| 15 | PROJ-13 · Wire contract: `AquarellePhotoEvent.reliefDepth` required finite 0..1, guard rejects, `createPhotoEvent` RangeError, clone copies; AQTL `SCRIPT_TIMELINE_BINARY_VERSION = 10`, v3..v10 readable, v10 appends f64 reliefDepth after u8 blend (blend offset 107, reliefDepth 108, 116-byte one-photo body), v9/v8 decode reliefDepth 1 (v8 also blendMode normal); encode/decode reject out-of-range invalid-value; JSON arm requires reliefDepth with no default (json-invalid); roto schema round-trips and `isEnginePayloadAquarellePhoto` rejects missing/non-finite/out-of-range | ✓ VERIFIED | `photoEvent.ts:68, 114-115, 181-183, 203, 227`; `scriptTimelineCodec.ts:170, 182, 1011-1016, 1046, 1445, 1461-1462, 1667-1674`; `physicsPaintRotoScriptSchema.ts:202, 310, 793`; `photoEvent.test.ts` 11, codec photo tests, schema tests pass |
| 16 | PROJ-13 · Document track/parser + store + display fingerprint + record forwarding: `PhotoReferenceTrack.reliefDepth` persisted; `parsePhotoReferenceTrack` keys include reliefDepth, missing → 1, invalid → exact message fail-closed; `setPhotoReferenceReliefDepth` validates 0..1 → `{ ok:false, reason:'invalid-relief-depth' }`, same-value no-op (no undo/revision bump), display-preference class; `setPhotoReferenceSource` defaults reliefDepth 1; `encodeCanonicalPhotoReferenceDisplay` appends reliefDepth term (document-revision encoder unchanged); `AquarellePhotoPlacementInput.reliefDepth` required, forwarded verbatim into `createPhotoEvent`, survives restore/remap | ✓ VERIFIED | `efxPaintDocument.ts:192`; `efxPaintDocumentParsers.ts:115, 442, 467-481`; `efxPaintStore.ts:1221, 1301, 1416-1425`; `efxPaintDocumentRevision.ts:154`; `aquarelleRecordState.ts:3571, 3595`; `efxPaintStore.photoReference.test.ts` 17 + parser/record-state tests pass |
| 17 | PROJ-13 · UI wiring: controller `reliefDepthPercent = round(track.reliefDepth·100)`, `DEFAULT_RELIEF_DEPTH_PERCENT 100`, `commitReliefDepth` ignores non-finite, `setReliefDepth` port default `{ ok:false, reason:'no-photo-reference' }`; dialog renders Relief depth row inside Compositing after Opacity (role slider, aria-label 'Relief depth', min 0 max 100 now reliefDepthPercent, output %, disabled/title rules, 'reveal' count stays 2); Studio routes `setReliefDepth` → `setPhotoReferenceReliefDepth`, `referencePaintReliefDepthAvailable` = decal-set membership with the live verdict ref, bundle + memo input, record forwards `referenceTrack.reliefDepth`; whole-app tsc green | ✓ VERIFIED | `physicsPaintPhotoReferenceController.ts:62, 134, 164, 204-207, 318`; `PhysicsPaintPhotoReferenceDialog.tsx:109-126, 215-224, 554-590`; `PhysicsPaintStudio.tsx:7996, 11345, 13200, 13322`; `PhysicsPaintPhotoReferenceDialog.test.ts` 82 pass; app tsc exit 0 |
| 18 | SC1 runtime: a painted decal's height deposits into the GPU relief field so Light/emboss shades decal relief and paper grain together (additive, 1:1 at 100%, gated by the stamp mask) | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Shader/engine/bake chain present and wired (truths 2-4); no WebGL2 in vitest — only source-scan pins + CPU numeric mirror; closes on live UAT (see Human Verification 1) |
| 19 | SC2 runtime: relief depth 0 renders the relief field byte-identical, a no-height source renders the field unchanged, the mixture follows the document paper origin/scale, deterministic in Paint inputs | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Guards/early-returns and shared mapping verified in source (truth 6); the rendered byte identity is GPU-only (see Human Verification 1) |
| 20 | SC3 runtime: the rendered paper-tooth gate gives full grain thin/semi-transparent, zero opaque/stacked, exact neutral at full coverage, ONE law for brush and decal | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | One GLSL law + TS twin verified (truth 7); smoothstep GPU output not executed by any test (see Human Verification 2) |
| 21 | SC4 runtime: brush relief legibility on rendered pixels — crests lift above unshaded pigment, shadows never crush to black, no 1-texel speckle/pixelization, live = committed = re-render | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Source law + numeric mirrors verified (truths 9-11); visual pixel result is runtime-only (see Human Verification 3) |
| 22 | SC5 runtime: Cmd-held stroke digs the relief on the GPU (c clamped at 0, repeated passes converge, deterministic replay, undo restores); Light panel renders the physical Lambert raking response; every neutral identity byte-exact; probe baselines stay valid | ⚠️ PRESENT_BEHAVIOR_UNVERIFIED | Dig source law + Lambert numeric law verified (truths 13-14); GPU field arithmetic / rendered lighting / probe digests are runtime-only (see Human Verification 4) |

**Score:** 17/22 truths verified (5 present, behavior-unverified)

### Deferred Items

None — Phase 68 (Studio API/MCP) does not cover the behavior-verification items above; they are not deferred, they are pending live UAT.

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/playground/shaders.ts` | `TOOTH_GATE_GLSL`, gated `reliefFS`/`decalReliefFS`, emboss law + mode 5 | ✓ VERIFIED | 4246 lines; laws read at 107-167, 3448-3918; wired into Engine; 18+32 source-pin tests pass |
| `packages/efx-watercolor/src/playground/Engine.ts` | `decalRelief` program, `depositDecalRelief`, `reliefDig`, `drawRelief` tooth bind, `MODE.reliefShade` | ✓ VERIFIED | 6577 lines; symbols read; no smoothing symbols; wired via bake/adapter |
| `packages/efx-watercolor/src/playground/decalRelief.ts` | CPU relief law + constants | ✓ VERIFIED | 180 lines; constants imported by shaders.ts; 21 tests pass |
| `packages/efx-watercolor/src/playground/toothGate.ts` | Shared gate TS twin | ✓ VERIFIED | 51 lines; no imports; 11 tests pass; imported by decalRelief.ts |
| `packages/efx-watercolor/src/payload/photoEvent.ts` | `reliefDepth` payload contract | ✓ VERIFIED | 229 lines; guard/RangeError/clone present; 11 tests pass |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `depositDecalRelief` seam | ✓ VERIFIED | 867 lines; interface + impl present; host interface untouched; 57 tests pass |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | `depositPhotoRelief` seam, 3 paths | ✓ VERIFIED | 1428 lines; 3 call sites before capture; tests pass |
| `app/src/components/physic-paint/roto/physicsPaintDecalRelief.ts` | raster + memoized loader + depthActive | ✓ VERIFIED | 117 lines; wired by bake module; tests pass |
| `app/src/components/physic-paint/roto/physicsPaintDecalReliefBake.ts` | production relief chain + seam | ✓ VERIFIED | 152 lines; wired in Play/Apply; 17 tests pass |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` | Play/Apply bake literals pass seam | ✓ VERIFIED | 5078 lines; seams at 2729 / 4347; wiring pins pass |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v10 + JSON arm | ✓ VERIFIED | 1778 lines; codec round-trip tests pass |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | schema reliefDepth serialize/parse/guard | ✓ VERIFIED | 920 lines; tests pass |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | placement input + forwarding | ✓ VERIFIED | 3796 lines; 3571/3595; tests pass |
| `app/src/efx-paint/document/efxPaintDocument.ts` | `PhotoReferenceTrack.reliefDepth` | ✓ VERIFIED | 366 lines; 192; tsc clean |
| `app/src/efx-paint/document/efxPaintDocumentParsers.ts` | fail-closed parser | ✓ VERIFIED | 773 lines; 442, 467-481; tests pass |
| `app/src/efx-paint/document/efxPaintDocumentRevision.ts` | display encoder reliefDepth term | ✓ VERIFIED | 357 lines; 154; tests pass |
| `app/src/stores/efxPaintStore.ts` | `setPhotoReferenceReliefDepth` + reason | ✓ VERIFIED | 2355 lines; 1221/1301/1416-1425; 17 tests pass |
| `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` | reliefDepth controller port | ✓ VERIFIED | 321 lines; 62/134/164/204-207/318; tests pass |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | Relief depth slider row | ✓ VERIFIED | 643 lines; 554-590 in Compositing after Opacity; 82 tests pass |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | Studio wiring | ✓ VERIFIED | 13881 lines; 7996/11345/13200/13322; Studio tests pass |
| `app/src/components/physic-paint/engine/aquarelleEnginePort.ts` | `reliefShade` union mirror | ✓ VERIFIED | 127 lines; 38; tsc enforces the mirror |
| `app/src/components/physic-paint/view/physicsPaintShortcutsHelp.ts` | 'Erode the relief (no paint)' | ✓ VERIFIED | 138 lines; 47; test pass |
| `app/vite.config.ts` | chunk budget (see Anti-Patterns) | ✓ VERIFIED (INFO) | 2048 limit documented as explicit user decision |
| `app/src/testUtils/packageFixture.ts` | fixture sweep | ✓ VERIFIED | changed in phase; no new deps |
| 17 declared test artifacts (`lightResponse.test.ts`, `relief.test.ts`, `toothGate.test.ts`, `decalRelief.test.ts`, `decalReliefEngine.test.ts`, `emboss.test.ts`, `solidMarker.test.ts`, `scattering.test.ts`, `underlayPickup.test.ts`, `engineAdapter.test.ts`, `determinismContract.test.ts`, `aquarelleBake.photoEvent.test.ts`, `physicsPaintDecalRelief.test.ts`, `physicsPaintDecalReliefBake.test.ts`, `physicsPaintRotoPlayScriptController.decalRelief.test.ts`, `aquarelleRecordState.photoEvent.test.ts`, `physicsPaintShortcutsHelp.test.ts`) | all exist (39/39 declared artifacts exist) | ✓ VERIFIED | full watercolor suite 65 files 1591 passed / 8 skipped; app targeted 13 files 336 passed; fresh re-runs 153 + 163 passed |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `shaders.ts` (uMode 5 arm) | `Engine.ts` (`MODE.reliefShade`, exportCanvas → readback → drawDisplay) | uMode 5 reads arm-level shade/crestGlint; `exportCanvas('reliefShade')` | WIRED | `Engine.ts:265, 320, 2589, 3453-3456`; lightResponse pins pass |
| `aquarelleEnginePort.ts` | `Engine.ts` | `AquarelleExportBackground` mirrors `ExportBackground`; tsc enforces | WIRED | `aquarelleEnginePort.ts:38`; app tsc exit 0 |
| `shaders.ts` (mode-4 neutral arm) | `probe/medium-engine/baselines/neutral-identity.json` | conditional legacy lines keep `digestPigment` valid without regeneration | PARTIAL (baseline preserved in source, not re-captured) | neutral-guard literals pinned; runtime digest preservation → Human Verification 4 |
| `Engine.ts` (`s.smoothRelief` branch) | `Engine.ts` (`reliefDig` → `drawRelief(-dig)` FUNC_ADD/ONE/ONE + `drawRelief(0)` MAX → `reliefFS`) | dig branch first statement of case 'brush' | WIRED | `Engine.ts:4379-4400, 4820-4831`; relief.test.ts 32 pass |
| `Engine.ts` (scriptBegin → smoothRelief → stamp) | `Engine.ts` (dig branch) | pointerdown latch, scriptBegin 11th arg, onStrokeEnd, AQTL bit 7 | WIRED | flag chain byte-identical (`relief.test.ts` pins; codec bit 7) |
| `photoEvent.ts` | `scriptTimelineCodec.ts` | encodePhoto/decodePhoto write/read reliefDepth at v10+; version gate 3..10; v9/v8 default 1 | WIRED | `scriptTimelineCodec.ts:170, 182, 1046, 1445`; codec tests pass |
| `physicsPaintRotoScriptSchema.ts` | `photoEvent.ts` | serialize writes reliefDepth; parse rebuilds event; guard mirrors | WIRED | schema tests pass |
| `decalRelief.ts` | `shaders.ts` | constants 0.25 / 0.5 via `glslFloat` into `TOOTH_GATE_GLSL` used by both shaders | WIRED | `shaders.ts:107-114`; toothGate/relief pins pass |
| `physicsPaintDecalRelief.ts` | `PhysicsPaintReferenceTransform.ts` / `physicsPaintReferenceStamp.ts` | `resolveReferenceDrawPlacement` (zoom = width/projectWidth) + `renderReferenceStampPixels` | WIRED | `physicsPaintDecalRelief.ts:57-92`; tests pass |
| `Engine.ts` (`programs.decalRelief`) | `shaders.ts` (`decalReliefFS`) | `g.program(S.decalReliefFS)`; deposit binds uHeight/uPaper/uCover(2)/uDepth/uOpacity and draws ONE/ONE into `this.relief` | WIRED | `Engine.ts:1157, 2860-2885`; decalReliefEngine.test.ts 11 pass |
| `engineAdapter.ts` | `Engine.ts` | adapter seam → `engine.depositDecalRelief` behind `disposed \|\| !engine` | WIRED | `engineAdapter.ts:322-329` + impl; engineAdapter.test.ts 57 pass |
| `Engine.ts` (`depositDecalRelief` texture) | `gl.ts` | `g.texture(width, height, RGBA8, flipped, LINEAR)` + `gl.deleteTexture` | WIRED | `Engine.ts:2860-2885` source read |
| `physicsPaintDecalReliefBake.ts` | `physicsPaintDecalRelief.ts` | depositor calls `decalReliefDepthActive` + `rasterizeDecalReliefPlacement`; `deposit(raster,w,h,depth,opacity)` | WIRED | `physicsPaintDecalReliefBake.ts:88-128`; 17 tests pass |
| `physicsPaintRotoPlayScriptController.ts` | `physicsPaintDecalReliefBake.ts` | both bake literals pass `depositPhotoRelief: createDecalReliefDepositSeam(...)` | WIRED | controller 2729, 4347; decalRelief pins pass |
| `physicsPaintRotoPlayScriptController.ts` | `aquarelleBake.ts` | `depositPhotoRelief` awaited before `captureFrameWithCoverage` on 3 paths | WIRED | `aquarelleBake.ts:1100-1103, 1123-1126, 1316-1337`; 6 decal rows pass |
| `physicsPaintDecalReliefBake.ts` | `engineAdapter.ts` | seam forwards raster to `adapter.depositDecalRelief` (optional seam no-op) | WIRED | bake seam tests pass |
| `decalRelief.ts` | `toothGate.ts` | imports `toothGate`/`aboveComposite`; toothGate imports nothing (no cycle) | WIRED | imports read; toothGate.test.ts 11 pass |
| `Engine.ts` (`drawRelief`) | `shaders.ts` (`reliefFS`) | binds uCover unit 2 (`this.cover.read.tex[0]`) + uTooth; brushRelief tooth=1; depositDecalRelief uCover unit 2 | WIRED | `Engine.ts:2860-2885, 4730-4747`; relief/decalReliefEngine pins pass |
| `aquarelleRecordState.ts` | `photoEvent.ts` | `recordAquarellePhotoPlacement` forwards `input.reliefDepth` into `createPhotoEvent` | WIRED | `aquarelleRecordState.ts:3571, 3595`; record-state tests pass |
| `efxPaintDocumentParsers.ts` | `efxPaintDocument.ts` | `parsePhotoReferenceTrack` validates/returns reliefDepth on the frozen track | WIRED | parsers 442, 467-481; document.ts:192; tests pass |
| `efxPaintStore.ts` | `efxPaintDocumentRevision.ts` | setter → `_setPhotoReferenceDisplayProperty`; display encoder reads `track.reliefDepth` | WIRED | store 1416-1425; revision 154; tests pass |
| `physicsPaintPhotoReferenceController.ts` | `PhysicsPaintPhotoReferenceDialog.tsx` | controller `reliefDepthPercent`/`commitReliefDepth` → dialog row `onInput` | WIRED | controller 164, 204-207; dialog 554-590; 82 tests pass |
| `PhysicsPaintStudio.tsx` | `efxPaintStore.ts` | port `setReliefDepth` → `setPhotoReferenceReliefDepth`; Paint handler forwards `referenceTrack.reliefDepth` | WIRED | Studio 7996, 11345; Studio tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `shaders.ts` `decalReliefFS` (`uHeight`) | placement raster pixels | `Engine.depositDecalRelief` ← adapter seam ← `createDecalReliefDepositSeam` ← manifest `decalSets[].maps.height.path` → `assetUrl` → fetch → `createImageBitmap(premultiply)` → `rasterizeDecalReliefPlacement` | Yes (manifest path only, no constructed path) | ✓ FLOWING |
| `shaders.ts` `decalReliefFS` (`uPaper`, `uCover`) | document paper texture + live coverage target | engine `paper.tex[0]` (bound by `depositDecalRelief`/`drawRelief`), `this.cover.read.tex[0]` at unit 2 | Yes | ✓ FLOWING |
| `decalRelief.ts` `decalReliefDeposit` / `depositDecalReliefIntoField` | height/paperHeight/mask/cover | pure CPU mirror of the GPU law (constants imported by `shaders.ts`; function exercised by tests — by design per 67-04) | n/a (numeric spec) | ✓ FLOWING (test-exercised) |
| `PhysicsPaintStudio.tsx` Relief depth slider → record | `referenceTrack.reliefDepth` | store `setPhotoReferenceReliefDepth` ← controller `commitReliefDepth` ← dialog `onInput`; `recordAquarellePhotoPlacement` → `createPhotoEvent` → AQTL v10 | Yes | ✓ FLOWING |
| `Engine.ts` `exportCanvas('reliefShade')` | background string | app `AquarelleExportBackground` → `MODE.reliefShade = 5` → `uMode 5` → readback | Yes | ✓ FLOWING |
| `physicsPaintDecalRelief.ts` loader | decoded Height bitmap | `resolveDecalHeightUrl(imageStore.decalSets.value, sourceRef)` → `assetUrl(set.maps.height.path)` | Yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Core watercolor relief/light/decal/tooth/event/adapter tests | `cd packages/efx-watercolor && npx vitest run src/playground/lightResponse.test.ts src/playground/relief.test.ts src/playground/decalRelief.test.ts src/playground/decalReliefEngine.test.ts src/playground/toothGate.test.ts src/payload/photoEvent.test.ts src/adapter/engineAdapter.test.ts` | 7 files, 153 passed / 8 skipped (1.32 s) | ✓ PASS |
| Core app decal-relief/bake/dialog/store/codec/schema tests | `cd app && npx vitest run <7 files>` (physicsPaintDecalRelief, physicsPaintDecalReliefBake, physicsPaintRotoPlayScriptController.decalRelief, PhysicsPaintPhotoReferenceDialog, efxPaintStore.photoReference, scriptTimelineCodec.photo, physicsPaintRotoScriptSchema.photo) | 7 files, 163 passed (1.27 s) | ✓ PASS |
| Full watercolor package suite | `pnpm --filter @efxlab/efx-watercolor exec vitest run` | 65 files, 1591 passed / 8 skipped | ✓ PASS |
| Targeted app photo/relief suite (13 files) | `pnpm --filter efx-motion-editor exec vitest run <13 files>` | 336 passed | ✓ PASS |
| App typecheck | `cd app && npx tsc --noEmit` | exit 0 | ✓ PASS |
| Package typecheck | `cd packages/efx-watercolor && npx tsc --noEmit` | exit 0 | ✓ PASS |
| Declared artifacts exist | all 39 `must_haves.artifacts` paths checked | 39/39 exist | ✓ PASS |
| Debt-marker scan | `grep -E "TBD\|FIXME\|XXX\|HACK\|PLACEHOLDER\|coming soon\|not yet implemented"` over the 25 changed impl files | 0 marker hits (only pre-existing `AQUARELLE_PLACEHOLDER_MAX_BYTES` identifiers) | ✓ PASS |
| Commit hashes in SUMMARYs | hashes checked against `git log` | 67 real commits exist | ✓ PASS |
| No dependency additions | `git diff --name-only 5fb7415ad..HEAD` filter package.json/pnpm-lock/Cargo | 0 hits | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| none declared (`scripts/*/tests/probe-*.sh`) | — | no probe shell script exists in the repo | SKIPPED |
| `packages/efx-watercolor/probe/medium-engine/run.mjs` (`--gate neutral-identity` etc.) | not run | headless-Chrome WebGL2 browser harness, not a shell probe; 67-01 assumption states probe baselines are intentionally NOT re-captured (manual follow-up only); its `harness.test.ts` runs green inside the watercolor full suite | SKIPPED (routed to Human Verification 4) |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
| ----------- | ----------- | ----------- | ------ | -------- |
| PROJ-13 | 67-03, 67-04, 67-05, 67-06, 67-08, 67-09, 67-10, 67-11 | Relief/bump with paper grain: decal height feeds relief mixed with the document paper texture; depth 0 leaves the field untouched | ✓ SATISFIED (code + wire + pipeline); rendered behavior pending UAT (truths 18-19) | `decalRelief.ts`, `shaders.ts`, `Engine.ts`, bake chain, codec v10, parser/store/dialog wiring; tests pass |
| PROJ-14 | 67-01 | Brush relief legibility: additive glint, shade floor, widened stride, live=committed=re-render | ✓ SATISFIED (code law + relief-shade export); visual legibility pending UAT (truth 21) | `shaders.ts` displaySource emboss block; `lightResponse.test.ts` 18 pass |
| PROJ-15 | 67-07 | Thickness-gated paper tooth — ONE gate law shared by brush and decal | ✓ SATISFIED (code law); rendered gate pending UAT (truth 20) | `TOOTH_GATE_GLSL` + `toothGate.ts` + Engine binds; `toothGate.test.ts` 11 pass; `relief.test.ts`/`decalReliefEngine.test.ts` pins pass |
| PROJ-16 | 67-02 | Cmd-held relief erosion: negative reliefFS deposit, clamped c=0, deterministic replay, repurposed `smoothRelief` flag | ✓ SATISFIED (code law); GPU dig pending UAT (truth 22) | `Engine.ts:4379-4400, 4820-4831`; `relief.test.ts` 32 pass; smoothing deleted |
| PROJ-17 | 67-01 | Raking light: physical Lambert; all neutral identities exact | ✓ SATISFIED (numeric law + export); rendered response pending UAT (truth 22) | `lightResponse.test.ts` numeric mirrors; `DEFAULT_LIGHT` and Light panel ranges unchanged |

**Orphaned requirements:** none — `REQUIREMENTS.md` maps PROJ-13..17 to Phase 67 and all five are claimed across the 11 plans; traceability table reads Complete. No other requirement maps to Phase 67.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| `app/vite.config.ts` | 294 | `chunkSizeWarningLimit` raised 2000 → 2048 (comment + `viteBuild.test.ts` cite explicit user OK 2026-12-19; measured 2,001.68 kB after 67-01) | ℹ️ Info | Guardrail "chunk budget 2 MB" read as 2 MiB = 2048 kB; documented and pinned; not a must-have failure |
| `67-REVIEW-DISPOSITION.md` | WR-01 | open code-review warning: redundant `assertFinite` on `photo.reliefDepth` in `encodePhoto` (unreachable branch) | ℹ️ Info | recorded disposition, not triaged; no functional impact |
| `67-REVIEW-DISPOSITION.md` | IN-01 | open: "Emboss 0 yields digAmount 0 (inert …)" comment inaccurate for solid-response brushes | ℹ️ Info | comment accuracy only |
| `67-REVIEW-DISPOSITION.md` | IN-02 | open: `referenceTrack` snapshot read before awaits — `reliefDepth` rides the pre-existing stale-snapshot window | ℹ️ Info | pre-existing pattern, not introduced as a must-have failure |
| `67-REVIEW-DISPOSITION.md` | IN-03 | open: `ExportOptions.background` admits `'reliefShade'` without a doc comment on the encoding | ℹ️ Info | documentation only |
| 25 changed implementation files | — | `TBD` / `FIXME` / `XXX` / `HACK` / `PLACEHOLDER` | — | none found |

### Human Verification Required

1. **Decal relief rendered on the GPU (PROJ-13 / SC1-SC2)**
   **Test:** Paint a converted Megascans decal with a Height map through Photo Reference Paint at Relief depth 100%, rotate/scale it, turn on a raking Light; then Paint again at Relief depth 0 and with a decal that has no Height map.
   **Expected:** Light/emboss shades the decal relief mixed with the paper tooth; depth 0 leaves the relief field byte-identical; no-Height leaves it unchanged; identical source bytes + transform + opacity give identical relief and the tooth follows the paper origin/scale.
   **Why human:** The rendered relief field and byte-exact neutral identities are GPU-only; vitest has no WebGL2 (source pins + CPU numeric mirror only).

2. **Thickness-gated paper tooth (PROJ-15 / SC3)**
   **Test:** Paint a thin semi-transparent wash, a fresh opaque stroke and stacked opaque strokes; paint a decal at partial opacity vs 100%; compare paper-grain visibility.
   **Expected:** Full paper grain where thin/semi-transparent, zero where opaque or stacked, exact neutral at full coverage; one gate law for brush and decal.
   **Why human:** The rendered smoothstep gate is GPU-only; the TS twin and shader text are pinned but the pixels are not.

3. **Brush relief legibility (PROJ-14 / SC4)**
   **Test:** Dark pigment thick stroke + max Emboss + raking Light; compare the live view, the committed frame and a bake/re-render; inspect at 1:1 for speckle.
   **Expected:** Crests lift above the unshaded pigment (additive glint), shadows never crush to black (0.35 floor), no 1-texel speckle/pixelization, live = committed = re-render.
   **Why human:** Visual legibility and live/committed/re-render agreement are runtime pixel behavior outside vitest.

4. **Cmd-held erosion + raking light + neutral identities (PROJ-16, PROJ-17 / SC5)**
   **Test:** Cmd+drag on a thick Emboss>0 stroke (and at Emboss 0), repeat the dig, undo; sweep the Light panel elevation grazing vs high; check neutral settings (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0) and the reliefShade export; optionally run the headless-Chrome probe `--gate neutral-identity` against the stored baselines.
   **Expected:** The dig erodes relief only (no paint/coverage/wet wake), clamps at c=0, repeated passes converge, Emboss 0 inert, deterministic replay, undo restores; grazing elevation shows strong crest highlight and shadow; all neutral identities byte-exact; probe digests unchanged without re-capture.
   **Why human:** GPU field arithmetic, undo state and rendered lighting are runtime-only; the probe harness is a browser harness and baselines were intentionally not re-captured (67-01 assumption).

5. **Relief depth modal row + live flow (PROJ-13 UI)**
   **Test:** Open the Photo Reference modal on a converted decal, drag the Relief depth slider in the Compositing accordion, check the disabled/tooltip states, Paint and reopen.
   **Expected:** The Relief depth row sits after Opacity with a 0-100% slider and % readout; the preview updates live; disabled without a source or for a non-decal source with the unavailable tooltip; Paint records the depth and it persists on reopen.
   **Why human:** Visual layout, live slider feedback and the modal flow are live-UAT territory (no UI/CSS contract tests per project rules).

### Gaps Summary

No gaps or blockers found. All 17 code-level and plan-level must-have truths are verified against the codebase: the shader laws (one shared tooth gate, gated decal relief deposit, stride-2 emboss normal + 0.35 shadow floor + additive crest glint, neutral guards, mode-5 relief-shade export), the Engine/adapter/bake wiring, the reliefDepth wire contract (payload, AQTL v10, JSON, roto schema), the document/store/parser, the modal + Studio wiring, and the Cmd-held dig law with the smoothing law deleted end-to-end. 153 + 163 targeted tests and the 65-file watercolor suite pass; app and package typechecks pass; no debt markers; no dependency additions; PROJ-13..17 all accounted for with no orphaned requirements.

The 5 remaining truths are runtime/pixel-level behaviors (GPU-rendered relief mix, byte-exact neutral identities, rendered tooth gate, visual relief legibility and live=committed=re-render agreement, GPU dig clamping + Lambert raking look + probe baselines). Vitest has no WebGL2, so they are present and wired but not behaviorally proven by any test — they close on live UAT (and, optionally, the headless-Chrome probe). Status is therefore `human_needed`, not `passed`. No later milestone phase covers these items, so none are deferred.

---

_Verified: 2026-12-19T11:54:00Z_
_Verifier: Claude (gsd-verifier)_
