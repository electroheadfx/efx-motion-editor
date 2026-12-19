# Phase 67: Relief, Grain & Light Response - Context

**Gathered:** 2026-12-19
**Status:** Ready for planning

<domain>
## Phase Boundary

The relief-and-light upgrade of v2.2.1 (ex-68, renumbered — the removed "Projection Commit Integrity" phase's PROJ-08/09/10 are superseded by quick 261217-s2u: photo placement is now an `AquarellePhotoEvent` script event + bake re-render). Five requirements, extended during discuss:

- **PROJ-13 — Decal Relief & Paper Grain:** a painted decal's height (the converted `_Height` asset) feeds the key's relief field, mixed with the document's paper tooth (`uPaper.g`) so the existing Light/emboss shades decal relief and paper grain together; depth 0 is an exact neutral; a source without a height map leaves the relief field unchanged; the mixture follows the document's paper origin/scale and is deterministic in the Paint inputs.
- **PROJ-14 — Brush relief legibility:** relief reads on dark pigments and thick strokes at high Emboss amplitude — crests lift above the unshaded pigment (additive light/sheen) instead of saturating at the multiplicative clamp; shadows never crush to black; the relief normal is smoothed (no 1-texel speckle or pixelized emboss at high amplitude); live, committed and re-render agree.
- **PROJ-15 — Thickness-gated paper tooth:** the paper-tooth term is weighted by what remains transparent above the paper (full grain where thin/semi-transparent, zero where opaque or built from stacked strokes; exact neutral at full coverage) — ONE gate law shared between brush deposits and decal deposits.
- **PROJ-16 — Cmd-held relief erosion:** the Cmd-held relief-only stroke erodes/digs the relief (negative deposit, down to a hole at c = 0) instead of the 261128-pfd smoothing; relief-only (never paints pigment), deterministic replay, repurposed `smoothRelief` flag.
- **PROJ-17 — Light response:** the Light panel drives a raking-light response — grazing elevation produces the strong crest highlight and shadow of the artist reference studies; all existing neutral identities stay exact.

Does **not** add:

- PBR shading of the converted Specular/Gloss/Normal/AO maps (the relief is the one shading input; those maps stay carried, not lit — spec §6).
- Tiling, animated/moving projections, live/streaming decal layer; image bytes in scripts; a `.mce` schema break (additive only); multi-key / multi-track projection.
- No new document render target beyond the key image.
- The old-project-phase "Projection Commit Integrity" scope (PROJ-08/09/10) — superseded by quick 261217-s2u.

</domain>

<decisions>
## Implementation Decisions

### Relief depth control (PROJ-13)

- **D-01:** **The relief depth lives in the Photo Reference modal — a "Relief depth" row beside Blend mode / Overlay opacity, per placement.** The value is recorded in the photo event at Paint time (AQTL payload bump), so each placement keeps its own depth and re-renders reproduce it exactly. — **Reversibility:** costly — the depth enters the persisted photo-event payload (AQTL codec) and every bake/re-render reads it.
- **D-02:** **Default = on at 100% when a decal with a Height asset is painted** — a decal pack shows its relief as soon as it is painted; depth 0 remains the neutral switch. A plain image source (no Height asset) has no relief and the row is disabled/absent.
- **D-03:** **0–100% slider, default 100%** — beside Overlay opacity; 0% = exact neutral, 100% = the calibrated full-relief law.

### Paper-grain mix law (PROJ-13, PROJ-15)

- **D-04:** **Additive tooth** — `relief = depth · (decalSigned + w · (uPaper.g − 0.5))`; the decal keeps its full height and a weighted paper-tooth term rides on top inside the placement mask; both terms are document-uv samples of the same `uPaper` texture (follows the document's paper origin/scale). **w = 0.25** (calibration start; live UAT may retune).
- **D-05:** **Same mask as the stamp** — `deposit = depth · mix · source alpha · overlay opacity`: transparent texels leave the relief field untouched; a lower Overlay opacity deposits proportionally lighter relief (matches SC3 "deterministic in the Paint inputs (… opacity)" and the Height asset's A = opacity mask).
- **D-06 (PROJ-15 [informational]):** **The tooth term is thickness-gated by what remains transparent above the paper** — full grain where the paint/decal is thin or semi-transparent, fading to zero where opaque or built from several stacked strokes; an opaque decal placement must not show the canvas weave on top of its relief; a semi-transparent placement (low Overlay opacity / alpha) lets the tooth through. **ONE gate law shared by brush deposits and decal deposits** — exact neutral at full coverage. The gate input = the accumulated composite above the paper at that texel: the decal's own mask (source alpha × Overlay opacity) combined with any paint above it (sheet transmittance / coverage), so stacked strokes and opaque paint fade the tooth to zero as well. The thickness-gated tooth-term law does not exist on the brush side yet: this phase introduces the one shared law and wires it into both sides (brush-side retrofit included). (The existing `reliefFS` deposit tooth gate — gating *whether* the brush deposits by tooth height — is a different law and stays.)

### Height → relief encoding (PROJ-13)

- **D-07:** **Positive-offset encoding: `c = depth · H`** (H = the converted Height byte value 0..1, mid 0.5). Every masked texel has c > 0, so the whole decal — peaks AND valleys — shades under the existing emboss (`if (c > 0.0)` gate untouched). Slopes are identical to the signed height (the offset cancels in the central difference); a flat height stays exactly neutral by the flat-field identity.
- **D-08:** **Amplitude 1:1 at 100%** — H spans 0..1 relief thickness units (mid-height ≈ 0.5, the top of the sheen depth gate 0.35) — comparable to a thick acrylic paint film. Calibration start value; live UAT may retune the constant.
- **D-09:** **Additive, like a dab** — the deposit adds to the relief field: a decal painted over strokes adds its height on top of the paint thickness; painting the same decal again adds again (PROJ-05 accumulation); where a later dab fully covers the decal, paint relief stacks on the decal height.

### PBR map use — q5 (PROJ-13)

- **D-10:** **Height only — confirm the boundary.** The relief reads ONLY the converted `_Height` asset's RGB and its A opacity mask; Specular, Gloss, Normal, AO stay carried-not-lit — no PBR shading of any map (spec §6 boundary; the relief is the one shading input).
- **D-11:** **The relief source is the combined `_Height` asset (Phase 65 D-07)** — RGB = the 0.5-centred combined height (Bump + Displacement equal 0.5/0.5 weights, recentred, single-map fallback), A = the opacity mask; already shipped by the Phase 65 converter — no re-conversion.

### Cmd-held relief erosion (PROJ-16 [informational])

- **D-12:** **The Cmd-held relief-only stroke becomes EROSION/DIG** — subtract height along the stroke down to a hole (c reaches 0 and the paper shows) — replacing the 261128-pfd 5-tap smoothing (`reliefSmoothFS`). Stays relief-only (never paints pigment), replays deterministically as erosion, and keeps its recorded stroke flag — repurpose the current `smoothRelief` bit (AQTL bit 7). — **Reversibility:** costly — the flag/gesture semantics reach the payload, script schema, duplicate projection, replay and bake.
- **D-13:** **Strength = reversed dab** — follows the brush's own Emboss amount and pen pressure (the same dab that deposits, negative): harder press / higher Emboss digs deeper; repeated passes dig down to the hole, clamped at c = 0.
- **D-14:** **Footprint = the brush tip's own footprint** — the same footprint law as the deposit: reuse `reliefFS` with a negative `uAmount` so the stamp/relief uniform-set lockstep is kept.
- **D-15:** **Paper tooth gated like deposits** (same `reliefFS` tooth gate) — one law, erosion = negative deposit. (The smoothing was tooth-free only because it was a diffusion, not a deposit.) Supersedes the 261128-pfd smoothing law and its "conservative diffusion" standing constraint.

### Brush relief legibility (PROJ-14)

- **D-16:** **Additive crest glint** — the specular sheen becomes a true additive white highlight composited on top of the shaded colour (the Solid Bristle study glint route); crests facing the half-vector read brighter than the unshaded pigment, above the paper limit. The diffuse lit/shadow stays the pigment-space transmittance shade.
- **D-17:** **Shadow shade floor** — clamp the shade at a calibration floor (0.35 as a start value, UAT may retune): the shadow side stays above the dark floor, the pigment's colour survives in shadow and never crushes to black.
- **D-18:** **Relief normal smoothed via a wider central-difference stride** — taps 2–3 document texels apart instead of 1: kills the 1-texel speckle and the pixelized emboss at high amplitude; a flat field still gives n = (0,0,1) exactly (neutral identity holds).
- **D-19:** **Live, committed and re-render agree** — the new shading law holds identically on the live canvas, the committed capture and the baked re-render.

### Light response (PROJ-17)

- **D-20:** **Physical Lambert contrast** — the diffuse term stays the physical `dot(n, L) − L.z` against the flat normal (a flat field is exactly neutral) and elevation acts purely through the light vector L: at grazing elevation the horizontal light dominates and the lit/shadow contrast on slopes rises strongly (light-facing crests bright, opposite slopes deep in shadow); at high elevation the response flattens toward neutral. No extra gain knob.
- **D-21:** **Defaults stay `DEFAULT_LIGHT` 125°/75°/2** — the Light panel's azimuth/elevation/intensity ranges are unchanged; the response law is what changes, not the defaults.
- **D-22:** **All existing neutral identities stay exact** — flat field, intensity 0, bump 0, uFlat 1, zero thickness (c ≤ 0 gate) and depth 0 all leave the render identical.

### Locked by the milestone spec and prior phases (do not re-litigate)

- **D-23:** **Phase 65 carries:** D-06 (converted maps are RGBA, A = opacity mask, straight alpha), D-07 (`_Height` asset formula: Bump + Displacement equal 0.5 weights, recentred, single fallback; `byte = round((0.5 + 0.5·s_h)·255)`), D-08 (colorSpace recorded; Height is Linear — linearise on use), D-13/D-14 (decal_sets manifest + thumbnail in the pack folder), D-15 (library-style ref by path).
- **D-24:** **Phase 66 carries:** D-10 (clip at key bounds), D-11 (prefiltered downscale + bilinear; ghost shares the sampling), D-12 (composite law — source-over, straight alpha, `alpha = source alpha × overlay opacity`, transparent texels untouched), D-13 (one shared transform mapping, preview = render), D-17 (2048-px decode cap must not re-downscale the source at stamp time).
- **D-25:** **Quick 261217-s2u carries:** photo placement is an `AquarellePhotoEvent` script event (tick, recordedOrder, photoId, playFrame, keyId, sourceRef, transform, opacity, projectWidth, blendMode); Reference Paint records the event and re-bakes; the bake composites the photo under the sheet via the dab law (`combinePhotoByCoveragePixels`, coverage raster); commit is `coverage-composite`; the wireframe placeholder overlay.
- **D-26:** **SC3 law:** the relief mixture follows the document's paper origin/scale (same `uPaper`, document uv) and is deterministic in the Paint inputs — same source bytes + transform + opacity ⇒ identical relief; depth 0 leaves the relief field byte-identical (exact neutral); a source without a height map leaves the relief field unchanged.

### Requirement amendments (locked docs updated with this discuss)

- **PROJ-14, PROJ-15, PROJ-16, PROJ-17** added to `.planning/REQUIREMENTS.md` and `SPECS/v2.2.1/image-projection-decals.md` §3; traceability corrected (PROJ-13..17 → Phase 67; PROJ-08/09/10 superseded by quick 261217-s2u).
- **ROADMAP Phase 67 renamed** "Decal Relief & Paper Grain" → **"Relief, Grain & Light Response"**; goal, requirements (PROJ-13..17), success criteria and guardrails updated. The guardrail "existing Light/emboss law (`LightSettings`, `uPaper.g`)" is **superseded by PROJ-14/15/16/17** (the emboss/light law is now in scope to change, with its neutral identities kept exact).
- Discussed §5 design questions **q5** (PBR map use) and **q9** (relief composition) are resolved in this context; the spec's §5 carries the resolution.

### Claude's Discretion

- Exact widget/labels/slider styling and disabled-state copy for the Relief depth row; where the depth draft is carried before Paint (track field vs controller draft signal).
- The concrete AQTL payload/codec bump for the photo event's depth field (and the codec version handling).
- Where the decal relief deposit lands in the bake pipeline (adapter seam vs engine method) — must keep live = committed = re-render and share the placement transform mapping (D-13 of 66).
- Exact normal stride within 2–3 texels; the exact shade floor within the calibration start (0.35); the emboss gain re-calibration implied by the glint/floor changes.
- The exact falloff shape of the shared thickness-gated tooth law (gate curve) and which engine quantity it reads (transmittance vs coverage) — the semantics are D-06.
- How the erosion stroke records/reads its flag in the schema/codec (repurposed `smoothRelief` bit) and the exact erosion calibration against Emboss amount/pressure.

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Milestone spec + planning

- `SPECS/v2.2.1/image-projection-decals.md` — the milestone source of truth: PROJ-01..17 (§3, amended), §4 Megascans conversion facts (Height formula context), §5 design questions (q5/q9 resolved here), §6 out of scope, §7 guardrails, §8 verification plan, §9 anchors.
- `SPECS/v2.2.1/README.md` — milestone index.
- `.planning/REQUIREMENTS.md` — PROJ-13..17 (this phase, amended); out of scope; traceability.
- `.planning/ROADMAP.md` §"Phase 67: Relief, Grain & Light Response" — amended goal, success criteria, guardrails.
- `.planning/phases/65-reference-source-import-megascans-decal-conversion/65-CONTEXT.md` — Phase 65 decisions carried: D-06 (RGBA, A = opacity mask), D-07 (Height asset formula), D-08 (colorSpace recorded), D-10..D-15 (converted home/naming/manifest/library ref).
- `.planning/phases/66-reference-placement-paint-stamp/66-CONTEXT.md` — Phase 66 decisions carried: D-10 (clip at key bounds), D-11 (resampling), D-12 (composite law), D-13 (one shared transform mapping), D-17 (decode-cap carry).
- `.planning/quick/261217-s2u-photo-placement-as-a-script-event/261217-s2u-SUMMARY.md` (and `261217-s2u-CONTEXT.md`) — photo placement as a script event (supersedes old phase 67: PROJ-08/09/10).
- `.planning/quick/261218-vgz-studio-reference-image-enhancement-modal/261218-vgz-SUMMARY.md` — Photo Reference modal overhaul (accordions: Colour reference / Geometry / Compositing + Opacity + Blend mode; paint-time blend mode).
- `.planning/milestones/v2.2.0-quick/261128-pfd-ajouter-cmd-paint-pour-lisser-l-emboss-t/` — the 261128-pfd smoothing quick being superseded (its law, constants, flag chain, tests).

### Skills (load before touching the matching surface)

- `.claude/skills/efx-studio-paint/SKILL.md` — the paint skill router (load first).
- `.claude/skills/efx-paint-emboss-light/SKILL.md` — the emboss/light law: `LightSettings`, the relief field (signed, 0 = neutral, `c > 0` gate), the one-source shading law, exact neutrals, sheen constants, seams and gates.
- `.claude/skills/efx-paint-photo-placement/SKILL.md` + `references/photo-placement.md` — photo placement script event, bake compositor, combine laws, seams/tests.
- `.claude/skills/efx-paint-parity-cache/SKILL.md` — KEY = CACHE, bake, sheet cache, capture merge, live = committed.
- `.claude/skills/efx-paint-solid-bristle/SKILL.md` → `references/surface-law.md` — the Solid Bristle study glint (the additive-glint precedent) and the surface relief law (`solidTooth`, study shade).
- `.claude/skills/efx-preact-reactivity/SKILL.md` — signals-only reactivity rules for the modal row.

### Code anchors

- `packages/efx-watercolor/src/playground/Engine.ts` — `relief` R16F target; `reliefFS` deposit (`uAmount`); `reliefSmoothFS` program + `reliefScratch` (to be replaced by erosion); `DEFAULT_LIGHT`; `setLight`; `drawDisplay` (`uSpecHalf`); `exportCanvas('coverage')`; `captureWhole`/`uploadWhole` (`relief` layer).
- `packages/efx-watercolor/src/playground/shaders.ts` — `reliefFS`, `reliefSmoothFS`, `displayFS`/`displayLayerFS`/`displaySurfaceFS` (emboss block: `if (c > 0.0)` gate, 5 taps, `litDelta`/`specDelta`/`shade` clamp 1.5, `lit = tMin + (tSrgb − tMin)·shade`), `PAPER_COLOUR`, `uPaper` (g = height 0..1), `EMBOSS_*`/`RELIEF_*` constants, `${glint}` (surface-only study glint).
- `packages/efx-watercolor/src/bake/aquarelleBake.ts` — bake options: `light`, `paper`, `compositePhotoPlacements(frame, placements, frameIndex, width, height, coverage)`, `captureFrameWithCoverage`.
- `packages/efx-watercolor/src/payload/photoEvent.ts` — `AquarellePhotoEvent` (fields above) — relief depth joins.
- `packages/efx-watercolor/src/payload/codec.ts` — AQTL payload codec (tag 3 / binary v8) — bump for the depth field; `smoothRelief` flag bit 7.
- `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` — `combinePhotoByCoveragePixels` (primary), `combinePhotoUnderSheetPixels` (fallback), `createAquarellePhotoCompositor`.
- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` + `physicsPaintRotoPlayScriptRenderer.ts` — the bake wiring (`light`, paper, photo compositor, `AquarellePhotoEvent` handling).
- `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` + `physicsPaintPhotoReferenceController.ts` — the modal (accordions, Overlay opacity, Blend mode) — gains the Relief depth row; `PhysicsPaintReferenceTransform.ts` — the shared placement mapping.
- `app/src/efx-paint/document/efxPaintDocument.ts` — `PhotoReferenceTrack` (transform, opacity, blendMode, …) — carrier for the modal's depth draft.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — Reference Paint handler (`recordAquarellePhotoPlacement` call site ~11217); `rasterOneKeyCore`.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — `recordAquarellePhotoPlacement`, `getAquarellePhotoEventsForFrame`, remove/restore.
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` — `smoothRelief` guard (~line 729); `physicsPaintRotoDuplicateScript.ts` — `smoothRelief` projection.
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — `captureFrame`, `captureCoverageFrame`, `captureSheet`; `packages/efx-paint-host/src/script/payload.ts` + `animation/types.ts` — `captureCoverageFrame?` seam.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — live light (`engine.setLight(light)` ~line 462); `app/src/components/physic-paint/view/RightPanelLightTab.tsx` — the Light panel; `app/src/stores/efxPaintStore.ts` (~1079) + `app/src/efx-paint/document/efxPaintDocumentParsers.ts` — LightSettings clamp bands.
- `app/src-tauri/src/services/decal_conversion.rs` — Height asset formula (`HEIGHT_MIX_WEIGHT` 0.5, `BUMP_SIGNED_OFFSET` 1.0, `DISPLACEMENT_TRUE_OFFSET`/`GAIN`, `signed_to_height_byte`).
- `packages/efx-watercolor/src/playground/emboss.test.ts` + `relief.test.ts` — the emboss/relief law gates and neutral-identity pins.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets

- **The relief field** (`Engine.relief`, R16F document target): additive per-dab deposit via `reliefFS` (watercolor) / `bristleReliefFS` (bristle); serialized in `captureWhole` (`read(this.relief.views[0], 1)`) and restored by `uploadWhole`; resized-document copies preserve it.
- **The emboss block** (`displaySource`): `c = reliefAt(uv)`, `if (c > 0.0)`; 5 taps; `n = normalize(vec3((l−r)·uReliefBump, (b−t)·uReliefBump, 1.0))`; `litDelta = uLightIntensity·(dot(n,L) − L.z)·uReliefBump·EMBOSS_GAIN (2.3)`; `specDelta = uLightIntensity·uReliefBump·smoothstep(0.05, 0.35, c)·EMBOSS_SPEC_GAIN (1.0)·max(pow(max(dot(n,H),0), 16) − pow(H.z,16), 0)`; `shade = clamp(1.0 + (litDelta + specDelta)·(1 − uFlat), 0.0, EMBOSS_SHADE_MAX (1.5))`; applied `lit = vec3(tMin) + (tSrgb − tMin)·shade` in pigment space, alpha never scaled. The exact-neutral identities live here (flat field / intensity 0 / bump 0 / uFlat 1 / zero thickness).
- **The `${glint}` precedent** — the Solid Bristle study path already composites an additive white glint (`col += solidW·uSolidGain·uLightIntensity·specT·uSolidGloss·0.32·covT·vec3(1.0,0.98,0.94)·(1−uFlat)`) — the route D-16 mirrors for the neutral path.
- **`uPaper`** — RGBA8 document texture (r = lit relief, g = height 0..1 mid ~0.5, b = mottle, a = fleck) sampled at document uv; paper preset/seed/strength from the document. Used by `reliefFS` (tooth gate `mix(1, smoothstep(thr−0.08, thr+0.08, h), uGrain)`), `fillFS`, granulation (`gran = 1 + uGranulation·(0.5 − paper.g)·2.2`), `paperLightFS`.
- **The photo-event bake seam**: `AquarellePhotoEvent` (sourceRef, transform, opacity, blendMode, projectWidth); `createAquarellePhotoCompositor` → `combinePhotoByCoveragePixels` (the engine dab law: `toSrgb(toLinear(sheet)·toLinear(stamp)^(1 − cover))`); `captureFrameWithCoverage` captures the frame (`exportCanvas('transparent')` — emboss already applied with the engine's relief + `light`) and the coverage raster together; the bake renderer already passes `light` and `paper` to the engine.
- **The Phase-66 stamp geometry**: `resolveReferenceDrawPlacement` → `renderReferenceStampPixels` → `composeStampPixels` — the shared placement mapping for decal sampling (transform, zoom).
- **The `_Height` asset** (Phase 65): RGBA WebP — RGB = `round((0.5 + 0.5·s_h)·255)` (0.5-centred signed height), A = opacity mask (straight); lossy q80, alpha lossless; `decal_sets` manifest carries its absolute path.
- **The `smoothRelief` flag chain** (261128-pfd): pointerdown `e.metaKey` (brush only) → `scriptBegin` 11th arg → `onStrokeEnd` 2nd arg → payload → AQTL bit 7; schema guard in `physicsPaintRotoScriptSchema.ts` (~729); duplicate projection in `physicsPaintRotoDuplicateScript.ts`; record/restore in `aquarelleRecordState`.
- **`reliefSmoothFS`** (the law D-12 replaces): 5-tap pair-symmetric diffusion, `RELIEF_SMOOTH_KERNEL = 3`, `RATE = 0.3`, `DEADBAND = 1e-4`; its scratch target lives OUTSIDE `docTargets()` and must be nulled beside `forgetLayer()` in `createDocument` and `restore`.
- **`LightSettings`** — per paint-layer document; degrees (`azimuth` 0..360 wrapped, `elevation` 0..90, `intensity` 0..4); render-only; `DEFAULT_LIGHT = { azimuth: 125, elevation: 75, intensity: 2 }`; `Engine.drawDisplay` builds `uSpecHalf = normalize(L + (0,0,1))` once per draw.

### Established Patterns

- Exact neutral identities (flat field, intensity 0, bump 0, uFlat 1, zero thickness) — every new shading term must keep them exact; the flat-field zero relies on `dot(n,L) − L.z` and `pow(H.z,g)` NOT being precomputed.
- The emboss fold happens before the ONE `shade` clamp; alpha is never scaled by light; `shade == 1` emits byte-identical legacy lines.
- Live = committed = re-render parity (displayFS mode 2/4, cached-base round-trip, bake capture).
- Preact signals only; native `disabled` + explanatory `title`; no standing warning lines.
- Determinism / bit-identity gates; `vitest run` never watch; do not start the dev server; chunk budget 2 MB.
- Bit-only payload flags (no payload byte) for `smoothRelief`; a new photo-event field bumps the AQTL codec.
- One shared transform mapping (preview = render); the photo is the base under the sheet, a dab replaces by coverage.
- Disk-reference law: heavy media never enters the `.mce`; absolute paths; missing file → existing missing state.

### Integration Points

- **Photo event → codec → record state**: the relief depth joins `AquarellePhotoEvent` (AQTL tag 3 / binary v8 bump) and flows through `recordAquarellePhotoPlacement`, `getAquarellePhotoEventsForFrame`, snapshot round-trip, duplicate projection.
- **Bake path**: the decal relief must deposit into the bake engine's relief field before capture (the emboss shades it at capture with `input.light` + paper) — a new seam beside `compositePhotoPlacements` (which stays the colour compositor); three bake call sites in `aquarelleBake.ts` (~1081, ~1100, ~1302).
- **Photo Reference modal**: a `Relief depth` row in the Compositing accordion (Opacity / Blend mode neighbourhood), controller signal draft, native disabled for non-decal sources.
- **Emboss shading law**: `displaySource` shared by `displayFS` / `displayLayerFS` / `displaySurfaceFS`; `Engine.drawDisplay` light uniforms; the surface (Solid Bristle) path must keep its own study shade untouched except where the shared law says so.
- **Erosion stroke**: the Cmd-held relief-only branch in `Engine` (currently `reliefSmoothDab`) switches to the negative-`reliefFS` deposit path; `reliefSmoothFS` program + scratch removed; the `smoothRelief` flag chain stays (repurposed semantics).
- **Light panel** (`RightPanelLightTab`) + `LightSettings` + `DEFAULT_LIGHT` — unchanged controls; the response law is in the shader.

</code_context>

<specifics>
## Specific Ideas

- User (tooth gate, PROJ-15): "The paper-tooth term must be thickness-gated — same gate law as the brush side (PROJ-15): weight the tooth term by what remains transparent above the paper — full grain where the paint is thin / semi-transparent, fading to zero where it is opaque or built from several stacked strokes. An opaque decal placement must not show the canvas weave on top of its relief; a semi-transparent placement (low Overlay opacity / alpha) lets the tooth through. Share one gate law between brush deposits and decal deposits, exact neutral at full coverage."
- User (erosion, PROJ-16): "the Cmd-held relief-only stroke should ERODE / DIG the relief — subtract height along the stroke, down to a hole (c reaches 0 and the paper shows) — instead of the current relief smoothing (261128-pfd 5-tap diffusion). It stays a relief-only stroke (never paints pigment), replays deterministically as erosion, and keeps its recorded stroke flag (repurpose the current smoothRelief bit)."
- User (erosion confirm): "reversed dab: the dig follows the brush's own Emboss amount and pen pressure (the same dab that deposits, negative) … the brush tip's own footprint … reuse reliefFS with a negative uAmount so the stamp/relief uniform-set lockstep is kept … gated by the paper tooth like deposits (same reliefFS tooth gate), not tooth-free: one law, erosion = negative deposit."
- User (PROJ-14): "relief reads on dark pigments and thick strokes at high Emboss amplitude — crests lift above the unshaded pigment (light/sheen) instead of saturating at the multiplicative clamp, and shadows never crush to black; the relief normal is smoothed (no 1-texel speckle or hard/pixelized emboss at high amplitude); live, committed and re-render agree."
- User (PROJ-17): "the Light panel drives a raking-light response — grazing elevation produces the strong crest highlight and shadow of the artist reference studies; all existing neutral identities stay exact (flat field, intensity 0, bump 0, uFlat 1, zero thickness, depth 0)."
- Phase 65 carry (height asset): "Height = one _Height asset built from BOTH maps when present — Bump (micro) + Displacement (macro), recentred; fallback to whichever single one exists; neither → named error."
- Phase 65 facts: relief field is R16F signed paint thickness (0 = neutral, not 0.5-centred; emboss shades only c > 0; negative = Lift erosion); paper height `uPaper.g` is 0..1 with ~0.5 mid (shading uses paper.g − 0.5).

</specifics>

<deferred>
## Deferred Ideas

- None new — discussion stayed within phase scope (PROJ-14/15/16/17 were folded into the phase by the user during discuss).

### Reviewed Todos (not folded)

- `261024-frame-fade-compositing.md` — "Frame fade — compositing/export cumulative-frame crossfade". Matched only on keywords `opacity`/`source` (score 0.6); reviewed and not folded in Phases 63, 64, 65, 66 — unrelated to relief. Reviewed again here, not folded.

</deferred>

---

*Phase: 67-Relief, Grain & Light Response*
*Context gathered: 2026-12-19*
