<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Gating — per-pixel law marker
- A new per-pixel marker target records which texels were painted by the Solid Bristle response; the display blends the shipped emboss and the study surface per texel. (Artist ruling, 2026-12-06: "Per-pixel law marker".)
- D-1 (whole-sheet re-light via a sheet-sticky flag) is REJECTED. A mixed sheet keeps each stroke's law: existing Medium/Watercolor strokes never lose their shipped relief bytes or their shipped display look.
- The marker is written only by the bristle-solid deposit path; every other brush never allocates or touches it, so existing-brush renders stay byte-identical.

#### Amplitude — Emboss drives the surface
- The existing Emboss row (0..5 UI, stored 1:1, engine /100) drives the study surface: 0 = no surface response, the study preset (engine 0.02) = the reference look, 5 = strong.
- The baked study gains are replaced by the row; the shade clamp widens so Emboss is monotone at every value (UAT: "Emboss 1 changes nothing" must be fixed).
- The paper term follows the same gain, so lowering Emboss at the sheet level means less paper lift, not only less film shade.

#### Default tip — generated mask + frozen anchored law
- Solid Bristle ships a NEW generated, deterministic 512x512 mask built from the study's clump statistics (never the reference asset): ~7 lanes across, dotted along the stroke, dot length ~8 px, ~12% solid coverage, with the measured duty/pitch/jitter.
- The mask is bundled under `wc/default-bristle-solid` and set as the Solid Bristle row's default `textureId`. The frozen 261203-h8x `tipStrokeAnchored` sampling is reused as-is; no tip-law change.
- Existing bundled tips, their masks, their manifest entries and every other brush's default texture stay untouched.

#### Lane character — the mask carries the dots
- The dotted/broken deposit comes from the generated mask's dot field, not from a new procedural dot law in the gather. The gather's tooth/relief path and the frozen tip sampling are the only consumers.
- With no user texture pick the default generated mask supplies the reference lanes; with a user pick the picked texture keeps honoring the same (frozen) sampling.

### Claude's Discretion
- Exact marker format (R8 vs bit-packed), marker lifetime/undo semantics, and the display blend implementation are engineering choices constrained by: existing-brush byte identity, live-committed parity, and the cost bar.
- The generated mask's exact noise recipe and file encoding (must be deterministic and reproducible from a committed generator script) are engineering choices constrained by the measured clump statistics.

### Deferred Ideas (OUT OF SCOPE)
None stated in `261206-gjh-CONTEXT.md` — the four rulings above define the whole scope.
</user_constraints>

# Quick Task 261206-gjh: Solid Bristle Q2b (corrective) — Research

**Researched:** 2026-12-06
**Domain:** efx-watercolor WebGL2 engine — sheet-persistent per-pixel state, display-shader blending, the Emboss parameter chain, brush-tip mask assets, and the headless probe harness
**Confidence:** HIGH on every integration point (all read verbatim this session); MEDIUM on the marker-format and mask-mapping choices (Claude's Discretion)

## Summary

Q2 (261206-dui) failed UAT on three root causes recorded in `261206-dui-SUMMARY.md`: (1) the study surface program is selected **per draw** by a sheet-sticky boolean (`this.surfaceLaw`), so it re-lights the whole sheet including bare paper; (2) Emboss is inert because the study block's gains are baked (`SOLID_FILM_SCALE 10.8 × 50` saturates the `[0.55, 1.45]` shade clamp at every Emboss ≥ 1); (3) the procedural tip paints 14 straight continuous segments instead of the reference's ~7 dotted lanes. Q2b replaces each cause with a mechanism the engine already has a pattern for: a per-texel marker layer (the `lastTouch`/`relief` sheet-state pattern), a display-blend driven by an Emboss-derived uniform, and a generated bundled `.mask` that carries the dots through the frozen `tipStrokeAnchored` sampling.

The marker is the only genuinely new sheet state. Everything else is display math inside one program, a uniform upload in `drawDisplay`, a committed Node generator that writes a 262,144-byte asset, one manifest entry, and one preset default. The blast radius is concentrated in five test files that pin the LayerId union / undo lists (arithmetic gate at 6), the surfaceLaw plumbing, the bundled-tip count (22) and the bristle-solid preset bag (`textureId: null`).

**Primary recommendation:** Add the marker as a single-channel NEAREST `HALF_FLOAT_R` sheet layer following the `relief`/`lastTouch` pattern (reuses `readHalf` capture, `Uint16Array` WholeDoc, history formats, `touch()` snapshots — an R8 marker would need a new format, a byte readback, and a widened `WholeDoc` type, all of which `gl.ts` lacks); retire the `surfaceLaw` sticky flag for one blended display program weighted per texel by the marker; drive every study-only term from a `uSolidGain = clamp(emboss_engine, 0, 1) / 0.02` uniform uploaded beside `uReliefBump`; and ship `app/src/assets/brush-tips/bristle-solid.mask` from a committed deterministic generator script with the manifest entry in slug order and `textureId: 'wc/default-bristle-solid'` in the preset.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Law marker storage / undo / snapshots | Engine GPU layer (`Engine.ts` layer targets, history pool) | — | It is sheet pixels, not stroke metadata; every other sheet state lives here |
| Per-texel display blend | Display shader (`displaySource` generator) | Engine (`drawDisplay` uniforms) | The law is a function of per-texel state; selection by program cannot express mixed sheets |
| Emboss → surface amplitude | App row (0..5) → engine params (/100) → display uniform | — | Follows the existing Emboss chain; no new UI |
| Default dotted tip | App asset (`.mask` + manifest) + app store registration | Engine R8 upload (unchanged) | The frozen `tipMask` sampling consumes any registered mask |
| Dotted-lane character | The mask bytes themselves | Gather tooth/relief path (frozen) | Ruled: no procedural dot law in the gather |

## Findings

### F1 — Per-pixel law marker: every integration site

The marker must join **every** site the shipped sheet layers join. All of the following were read verbatim this session; line ranges are the exact sites.

**1. Type + sheet snapshot.** `Engine.ts:260` — [VERIFIED: packages/efx-watercolor/src/playground/Engine.ts:260]
```ts
export type LayerId = 'inkA' | 'inkB' | 'fixedA' | 'fixedB' | 'wet' | 'relief' | 'cover' | 'lastTouch';
```
`Engine.ts:269` — `WholeDoc` holds `layers: Record<LayerId, Uint16Array | Float32Array>` [VERIFIED: Engine.ts:269]. `SheetSnapshot` (272-286) currently carries `surfaceLaw: boolean` — that field is the Q2 sticky flag and its whole lifecycle is the thing Q2b replaces [VERIFIED: Engine.ts:272-286].

**2. Allocation.** `allocateTargets()` (1046-1087): `relief` is one R16F (`gl.R16F`) with `LINEAR` (1059); `lastTouch` is R32F double-buffered `NEAREST` (1067) — the two patterns the marker can copy. [VERIFIED: Engine.ts:1046-1087]

**3. Undo / history pool — THE THREE-LIST PIN.** `allocateHistory` pool 0 (1114-1124) declares exactly six formats with the comment "Grow all three lists together or the atlas copies the wrong layer." [VERIFIED: Engine.ts:1114-1124]
```ts
formats: [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA, HALF_FLOAT_R, HALF_FLOAT_R, FLOAT_R, HALF_FLOAT_R],
documents: 2
```
The matching `snapshotLayers()` list (`Engine.ts:4833-4839`) [VERIFIED: Engine.ts:4833-4839]:
```ts
return [this.ink.read.views[0], this.ink.read.views[1], this.wet.read.views[0], this.relief.views[0], this.lastTouch.read.views[0], this.cover.read.views[0]];
```
and the third list is the `travel()` pool-0 layer map. `coverageLifecycle.test.ts:305-369` pins all three as literals **and** gates them arithmetically: `expect(formats, 'allocateHistory pool-0 formats').toBe(6); expect(snapshot, 'snapshotLayers() entries').toBe(6); expect(travelPool0, "travel() pool-0 layer entries").toBe(6);` [VERIFIED: packages/efx-watercolor/src/playground/coverageLifecycle.test.ts:305-369]. Adding the marker makes this 7 in all three places, or undo silently copies the wrong layer.

**4. `docTargets()`** (1127-1147) — the wipe/bind list; ends `this.cover.read, this.cover.write` (coverage pinned LAST). The marker target joins this list. [VERIFIED: Engine.ts:1127-1147]

**5. Capture / restore / recreate.** `captureWhole` (1551-1573) reads every layer via `read` (half) or `readF` (R32F); `uploadWhole` (1576-1612) uploads back and re-stamps lastTouch ages; `applyWhole` (1615-1630) is the document-recreate path; `captureSheet`/`restoreSheet` (1694-1726) carry `{ whole, bristleContent, surfaceLaw, wetPeak, wetAgo }` and restore re-assigns `this.surfaceLaw = s.surfaceLaw;`. `liveSeed.test.ts:150-210` pins the exact `captureSheet` return literal including `surfaceLaw: this.surfaceLaw`. [VERIFIED: Engine.ts:1551-1726; packages/efx-watercolor/src/playground/liveSeed.test.ts:150-210]

**6. Resize.** (1495-1546) copies ink/wet/fixed/relief/cover/lastTouch (1518-1523) and disposes the old targets — the marker copy is added there. [VERIFIED: Engine.ts:1495-1546]

**7. Clear / reset.** `clear()` (2730-2753) wipes `for (const t of this.docTargets()) if (t !== this.paper) this.g.clearTarget(t);` then `this.bristleContent = false; this.surfaceLaw = false;`; `resetSheet()` (2765-2781) repeats both. [VERIFIED: Engine.ts:2730-2781]

**8. The flag's write site (to retire).** `beginBristles` (`Engine.ts:4119-4126`):
```ts
if (this.brush.id === 'bristle-solid') this.surfaceLaw = true;
```
[VERIFIED: Engine.ts:4119-4126]. This is the sheet-sticky statement the artist rejected: any one solid stroke turns the whole sheet's display law on.

**9. Marker WRITE sites (deposit paths).** Two paths must stamp the marker, both currently gated by nothing else:
- **Direct path** — `bristleInk` (4585-4642): when no stroke layer is open it composites ink/fixed then the cover program with `blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)` into `cover.read`. The marker write should ride exactly this law (same blend, same rect), gated `this.brush.id === 'bristle-solid'`. [VERIFIED: Engine.ts:4585-4642]
- **Layer path** — `commitLayer` (1254-1280) expands the rect by `Math.ceil(this.layerBlurRadius()) + 1`, calls `this.touch(expanded, false)` then `this.mergeStrokeLayer(expanded)`; `mergeStrokeLayer` (1364-1412) runs `strokeLayerMerge` into `ink.write`, `strokeLayerCover` into `cover.write`, mergeRelief into relief, then `g.blit` copy-backs and a bristleTouch wet stamp. The marker for a solid stroke commits in this same transaction (a fourth pass/statement or an extra channel in the layer). [VERIFIED: Engine.ts:1254-1412]
  - Note the branch: `layerStrokeActive()` (1166-1174) is `!s.smoothRelief && (edgeFade > 0 || edgeBlur > 0) && tool === 'brush' && isBristleResponse(...)`. Solid Bristle at Opacity 100 (stored `edgeFade` 0) with Edge blur 0 takes the **direct** path — so the direct-path stamp is not optional. [VERIFIED: Engine.ts:1166-1174]

**Format recommendation (Discretion input).** `gl.ts` is format-generic for targets (`target(w, h, formats, filter)` via `texStorage2D`) but its readbacks are `readHalf` (half-float only) and `readFloat` (R32F only) — **no byte readback exists**, and `WholeDoc` is typed `Uint16Array | Float32Array` [VERIFIED: packages/efx-watercolor/src/playground/gl.ts:80-267; Engine.ts:269]. An R8 marker would require a new `Format`, a byte readback helper, and a widened `WholeDoc` type. A `HALF_FLOAT_R` single-channel marker reuses `relief`'s entire pattern (allocation, readHalf capture/upload, history format `HALF_FLOAT_R` already listed). Filtering MUST be `NEAREST` (a `LINEAR` marker feathers the boundary and re-lights unmarked neighbour texels — the `lastTouch` NEAREST precedent). 0/1 is exact in half-float.

**Live-layer display nuance.** While a solid stroke is in flight, the layer-live variant may key on the *active brush* (`this.brush.id === 'bristle-solid'`) — that is per-stroke knowledge, not sheet-sticky state; the committed sheet blends by the marker. The layer's marker stamp happens at `commitLayer`; document this in the plan.

### F2 — Display blend per texel

Today there are four display generators, `shaders.ts:3287-3310` [VERIFIED: packages/efx-watercolor/src/playground/shaders.ts:3287-3310]:
```ts
displayFS = displaySource(false)
displayLayerFS = displaySource(true)
displaySurfaceFS = displaySource(false, true)
displaySurfaceLayerFS = displaySource(true, true)
```
and the surface variant is chosen **per draw** in `drawDisplay` (`Engine.ts:5208-5215`), with no target guard (so exports/captures also got the Q2 whole-sheet surface):
```ts
if (this.surfaceLaw) {
  this.surfacePrograms ??= { surface: this.g.program(S.displaySurfaceFS), surfaceLayer: this.g.program(S.displaySurfaceLayerFS) };
  p = layerLive ? this.surfacePrograms.surfaceLayer : this.surfacePrograms.surface;
}
```
[VERIFIED: Engine.ts:5200-5215]. Units in use: ink..underlay 0-9, layer samplers 10-13 when `layerLive` (5286-5289). WebGL2 guarantees at least 16 fragment texture units, so a new `uMarker` sampler at **unit 14** is available (gather peaks at unit 11; runtime `MAX_TEXTURE_IMAGE_UNITS` should still be asserted at boot) [ASSUMED — GLES 3.0 minimum is 16, not verified in this session].

**Study block anatomy (what a blended program must weight by the marker).** All read at `shaders.ts` this session:
- Heights (`shaders.ts:2907-2918`) [VERIFIED: shaders.ts:2907-2918]:
```glsl
float solidPaint(float thickness){ return thickness * ${SOLID_FILM_SCALE} * 50.0; }
float solidSurf(float thickness, float tooth){ float h = thickness * ${SOLID_FILM_SCALE}; return h * 50.0 + tooth * ${SOLID_PAPER_DEPTH} * 6.0 * max(exp(-h * 400.0), 0.35); }
```
with the generation-time comment "NO calibration uniform (SOLID_FILM_SCALE / SOLID_PAPER_DEPTH are interpolated into these strings at generation time)." — Q2b's gain uniform **retires this comment and the pin that enforces it** (`surfaceLaw.test.ts:307-321` pins `expectNotContains(source, 'uSolid')` beside the "NO calibration uniform" text) [VERIFIED: surfaceLaw.test.ts:307-321].
- Normals + occlusion + shade (`shaders.ts:2922-2979`): 8 `solidSurf` taps at ±1/±2 px; `nd` mixes d1/d2 at 0.8; groove loop over 8 directions at radii 3.0 and 7.0; then [VERIFIED: shaders.ts:2922-2979]
```glsl
float studyShade = 1.0 + 0.7 * (diff - L.z);
studyShade *= 1.0 - clamp(0.07 * 2.0 * occ, 0.0, 0.5);
shade = clamp(1.0 + uLightIntensity * (studyShade - 1.0), 0.55, 1.45);
```
guarded by `if (uFlat < 0.5)`. `solidSurf(0, tooth) = tooth * 0.35 * 6.0 * max(1.0, 0.35) ≠ 0` — this is the bare-paper re-light Q2 SUMMARY names.
- **hueTint is gated `if (shade < 1.0)`** (`shaders.ts:3024-3033`) — a study-only colour shift. In a merged program at marker 0, the *neutral* shade can also be < 1 (underlit slopes), so hueTint must additionally be gated by the marker, or it will tint shipped strokes. [VERIFIED: shaders.ts:3024-3033]
- **paperTint** (`shaders.ts:3037-3044`) [VERIFIED: shaders.ts:3037-3044]:
```glsl
paperCol *= mix(1.0, (0.976 + 0.035 * paper.g) * (1.0 + 0.10 * (shade - 1.0) - 0.25 * occ * uLightIntensity), 1.0 - uFlat);
```
`occ` is nonzero on bare paper — the occlusion paper lift must be marker-weighted too.
- **glint** (`shaders.ts:3048-3057`) reads `covT = coverRead(...)` — the *sheet* cover, which includes other brushes' cover. Marker-weight it (or weight by `m × solid cover`) or shipped strokes will glint under the study law. [VERIFIED: shaders.ts:3048-3057]
- The neutral emboss block (`shaders.ts:2980-3020`) is the shipped law (EMBOSS_GAIN 2.3, `EMBOSS_SHADE_MAX` 1.5, spec gloss 16) and must remain the exact code path at marker 0. [VERIFIED: shaders.ts:2980-3020]

**Blend shape that preserves byte identity.** Two mechanisms, use both:
1. **Keep the neutral generators untouched** and bind them when the sheet has NO marker content (a cheap sheet-level boolean "marker ever touched", maintained exactly like `bristleContent`). Marker-empty sheets then hit the identical program as today — the shipped committed baselines keep passing unmodified. This is the same permutation pattern as the gather's neutral/extended pair (`shaders.ts:3325-3365`).
2. **In the blended program**, compute the shipped neutral shade first (verbatim), compute the study shade, then `shade = mix(neutralShade, studyShadeGained, m)` — `mix(a, b, 0)` returns exactly `a` for finite `b` — and gate hueTint on `m > 0` rather than on `shade < 1` alone. `occ`/`paperTint`/glint deltas are multiplied by `m`. The probe must MEASURE unmarked-texel identity (see F5) — do not rely on the algebra.

### F3 — Emboss-driven amplitude: the full chain and the formula points

**Chain (all read verbatim):**
1. UI row: `aquarelleParamVisibility.ts` (`EMBOSS_MIN = 0; EMBOSS_MAX = 5;`, row `{ key: 'emboss', label: 'Emboss', group: 'relief', min: EMBOSS_MIN, max: EMBOSS_MAX, paint: BRISTLE_MEDIA }`) — stored 1:1 in the bag. [VERIFIED: app/src/components/physic-paint/view/aquarelleParamVisibility.ts:132-153,270-329]
2. Engine params: `params.ts:281`
```ts
emboss: clampSignedUnit(num(p.emboss, d.emboss) / 100),
```
so row 2 → engine 0.02 (the study preset), row 5 → 0.05, row 0 → 0. The recorded stroke bag carries the signed −100..100 form (erase-emboss), medium records keep 0..100. [VERIFIED: packages/efx-watercolor/src/playground/params.ts:270-287; app/src/components/physic-paint/view/aquarelleRecordState.ts:80-109]
3. Engine consumption TODAY: `reliefAmount = P.emboss * amount * RELIEF_GAIN * embossPress` (`Engine.ts:3560`) drives the R16F relief texture — the **neutral** emboss law. The surface display reads **no Emboss value at all**; its gains are baked (`bristles.ts:250-294`: `SOLID_FILM_SCALE = 10.8`, `SOLID_PAPER_DEPTH = 0.35`, `SOLID_TOOTH_LO = 0.25`, `SOLID_TOOTH_HI = 0.75`; comment: display constants compile-time, gather constants runtime uniforms). That is the inertness. [VERIFIED: Engine.ts:3560; packages/efx-watercolor/src/playground/bristles.ts:250-294]

**Gain mapping.** `uSolidGain = clamp(engineEmboss, 0, 1) / 0.02` gives: row 2 → 1.0 (reference look exactly), row 5 → 2.5 (strong), row 1 → 0.5, row 0 → 0 (no surface response). **Formula points that must consume it:**
- `solidPaint`/`solidSurf` heights (`shaders.ts:2907-2918`) — scale `h` by the gain so the normals AND the occlusion loop (which reads the same heights) both follow it. The paper term (`tooth * SOLID_PAPER_DEPTH ...`) follows automatically because it is inside `solidSurf`, satisfying "the paper term follows the same gain".
- `studyShade` + clamp (`shaders.ts:2976-2978`) — widen the clamp so the gained response is monotone (UAT: probe d1 p95 saturates at 431 ulps today); exact bounds are Discretion.
- `paperTint`'s occlusion lift `- 0.25 * occ * uLightIntensity` (`shaders.ts:3042`) — scale by the gain (paper lift, per the ruling).
- `glint` (`shaders.ts:3048-3057`) — Discretion whether the shine follows the gain; it is study-only, so at minimum marker-weighted.

**Upload site.** `drawDisplay` uploads beside `gl.uniform1f(p.u.uReliefBump, RELIEF_BUMP)` (`Engine.ts:5264`) and the light radians block (5259-5273); `LightSettings { azimuth; elevation; intensity }` with `DEFAULT_LIGHT = { azimuth: 130, elevation: 38, intensity: 1 }` (`Engine.ts:204-214`) is render-only and `setLight` clamps intensity 0..4 (2252-2264). `uLightIntensity` stays as the global light control; the gain multiplies the STUDY DELTA separately (`studyShade - 1`), which is the only way Emboss 0/1/2/5 can be monotone at every value. [VERIFIED: Engine.ts:204-214,2252-2264,5259-5273,5264]

**Do not double-count.** Emboss also scales the neutral relief deposit (`reliefAmount`, 3560). The surface heights read the film (`thickness`), not the relief texture, so the two calls are independent — but a plan must not also fold the Emboss factor into the surface through the film.

### F4 — Generated mask: format, registry, and the frozen law

**`.mask` file format** (all verified):
- Raw bytes, one 8-bit RED channel per texel, `512 × 512`, exactly 262,144 bytes — `deriveMask.ts`: `export const TIP_MASK_EDGE = 512; export const TIP_MASK_BYTES = TIP_MASK_EDGE * TIP_MASK_EDGE;` with alpha-vs-luminance derivation branches. [VERIFIED: packages/efx-watercolor/src/brushes/deriveMask.ts:40-69]
- Upload: `Engine.ts:2591-2620` — `gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, b.tipSize, b.tipSize, 0, gl.RED, gl.UNSIGNED_BYTE, tipSource)`, mipmaps generated, `LINEAR_MIPMAP_LINEAR`; `tipRowsForUpload` flips rows for masks. [VERIFIED: Engine.ts:2591-2620]
- No generator exists. `scripts/build-brush-tips.ts:120-190` is a dev-only ImageMagick converter (`[sourcePath, '-filter', 'Lanczos', '-resize', '512x512!', '-depth', '8', 'rgba:-']` → deriveMask → all-zero check) requiring a source PNG. Q2b must add a committed deterministic Node script that emits the 262,144 bytes directly (nothing to convert — the study statistics are the input). [VERIFIED: scripts/build-brush-tips.ts:120-190]

**Registry and manifest.**
- `app/src/assets/brush-tips/manifest.json` — `{ "tips": [...] }`, 22 entries, first `{"id": "wc/default-wootha-002", "name": "Wootha 002", "file": "wootha-002.mask"}`, last `wc/default-wootha-charcoal-023`; 22 `.mask` files beside it. [VERIFIED: app/src/assets/brush-tips/manifest.json]
- `app/src/stores/builtinBrushTips.ts` — the loader: `import.meta.glob('../assets/brush-tips/*.mask', { query: '?url', eager: true })` URL map, per-file fetch, fail-closed double gate (`mask.length !== TIP_MASK_BYTES` then `registerMask(id, mask)`), ONE `batch()` compare-then-write. It boots in BOTH realms. [VERIFIED: app/src/stores/builtinBrushTips.ts:1-221]
- **Slug-order hazard:** the manifest must stay lexicographic (`builtinBrushTips.test.ts:96-113` pins `ids` sorted AND `tips[0] = wc/default-wootha-002` AND `tips.length = 22`, plus `loaded = 22` at 122 and `builtinMaskEntries()` length 22 at 142). `wc/default-bristle-solid` sorts BEFORE `wootha-002` — the new entry becomes the FIRST entry, and every one of those pins updates 22 → 23 and the first-entry literal. [VERIFIED: app/src/stores/builtinBrushTips.test.ts:96-113,122,142]
- The generator script must insert the manifest entry in sorted position (the build script's lexicographic ordering is the law).

**Default tip in the preset.** `brushes.ts:694-725` is the `bristle-solid` preset — defaults include `emboss: 2, textureId: null` and `tip: bristleTip` [VERIFIED: packages/efx-watercolor/src/playground/brushes.ts:694-725]. Setting `textureId: 'wc/default-bristle-solid'` flows through `brushBridge.ts` `resolveStrokeBrush`: `textureId: mask ? textureId : null, ... tipStrokeAnchored: mask !== null && tipStrokeAnchored === true ? true : undefined,` with `isTexturedBristleResponse` requiring a non-empty textureId, a resolvable mask, and a bristle preset [VERIFIED: packages/efx-watercolor/src/playground/brushBridge.ts:101-142]. Record-time marking is automatic: `aquarelleRecordState.ts:1457-1458` writes `tipStrokeAnchored: true` whenever `snap.textureId !== null && isTexturedBristleResponse(snap.brushId, snap.textureId)` [VERIFIED: app/src/components/physic-paint/view/aquarelleRecordState.ts:1457-1458]. **The frozen law needs no change.**

**The frozen sampling** (`shaders.ts:1330-1371`, read verbatim) [VERIFIED: shaders.ts:1330-1371]:
```glsl
float alongPx = uAlongPx - qs.y * hw;
float along = (alongPx / hw) / max(uTipAlongStretch, 1e-3);
...
float th = uRough * 0.45;
return smoothstep(th, th + 0.5, t);
```
**Mask-bytes hazard:** at Solid Bristle's `roughness 0.4` the threshold is 0.18 with full pass at 0.68 — baked dots must sit near full alpha inside the lanes or the smoothstep carve erases them; the measured mean alpha 32.3/255 (12.4 % coverage) is a SPATIAL statistic (sparse near-solid dots), not a global dimmer to bake in. The 474×910 reference is not square — the generator must choose the mask-space mapping (preserve 7 lanes across and ~16 dots per column as structure; sizes rescale by the axis factors ~512/474 across and ~512/910 along), and the document-space duty/pitch is set by `uTipAlongStretch` at draw time — pin it with the probe bars (F5), not by arithmetic alone.

### F5 — Probe gates: what exists, what must be created

**Defined bars — `tipLaw.mjs` (quote, [VERIFIED: packages/efx-watercolor/probe/medium-engine/tipLaw.mjs:1-119,460-609]):**
- `BAR-BEAD-GONE`: "anchored arm's tipAutocorr.beadWindowPeakR (the +/-25 % window around that cell's echoed dab spacing) is <= 0.6 x the shipped arm's topPeakR AND <= 0.5 absolutely".
- `BAR-CONTINUITY`: "anchored arm's tipAlongRuns median AND max are >= the shipped arm's (no regression)".
- `BAR-ACROSS`: "anchored across profile is NON-COLLAPSED — anchored tipBands > 0 AND anchored tipAcrossDuty > 0 — and the anchored/shipped duty ratio is PRINTED".
- Also defined in the harness: `BAR-SHIPPED-DEFECT`, `BAR-TIP-PERIOD`, `BAR-REPLAY`, `BAR-IDENTITY` (names only — definitions are in the same file if a plan needs them).
- Operands already shipped by Q1 (261206-bz1): `--brush bristle-solid --texture wc/default-bristle-solid`; `run.mjs` resolves bundled masks from `app/src/assets/brush-tips` via `BUNDLED_TIP_MASK_BYTES = 262144` and proves `tipMix 1` / `tipNote null` for `wc/` ids [VERIFIED: packages/efx-watercolor/probe/medium-engine/run.mjs:700-760,940-990]. **Zero harness work to measure the new mask through the frozen anchored law.**

**Instruments for the marker/Emboss gates:**
- Existing-brush identity: `compare.mjs` committed-baseline mode compares every recorded digest + the FIELDS list (`digestPaper, digestTransparent, digestWhite, digestPigment, byteLength, width, height, opaqueExport*`, alpha-law fields) [VERIFIED: packages/efx-watercolor/probe/medium-engine/compare.mjs:195-244]; the Q2 raw relief digest is `digestRelief` — FNV-1a over the full-sheet HALF_FLOAT_R relief bytes, "additive outside compare.mjs's FIELDS" [VERIFIED: packages/efx-watercolor/probe/medium-engine/probe.ts:10849-10871].
- Emboss monotonicity: `surfacePrecisionReport` (probe.ts ~7392-7434) emits normalized central differences d1/d2 in ulps, median/P5/P95, plus relief statistics — emitted only for `scenario === 'bristle-tip' && resolvedBrush === 'bristle-solid'` (probe.ts:10739-10741). Run at `--emboss 0/1/2/5` and assert monotone d1 growth without clamp saturation [VERIFIED: probe.ts:10739-10741 is the emission condition; the per-emboss sweep uses the shipped `--emboss` operand].
- Live-committed parity: **no dedicated bar exists in the harness** — declare and build it (a same-session capture rendered live vs the committed/baked path, compared with `compare.mjs --other`).
- Determinism: re-run identical scripts and compare with a committed baseline (`compare.mjs` exit 1 on any field drift).
- Mixed-display cost at 1080²/2K: `bakeMs`/`renderMs` are PRINTED, "never compared" (compare.mjs) — the cost bar must be declared by the plan, not inherited.
- The `writeResult` digest block already carries `brush`, `emboss`, `light`, `body` operands per capture, so a new marker scenario slots in without a new file format [VERIFIED: probe.ts:10836-10880].

### F6 — Integration risks and the test-pin blast radius

| Pin / site | File | What breaks |
|---|---|---|
| LayerId union + three six-entry lists + arithmetic gate `6 === 6 === 6` | `coverageLifecycle.test.ts:305-369`, `lastTouch.test.ts:145-172` | Marker makes them 7 in three lists + two literals |
| `captureSheet` return literal incl. `surfaceLaw: this.surfaceLaw` | `liveSeed.test.ts:150-210` | Retiring the flag edits the literal |
| Sticky-flag plumbing + four-way pick + declaration parity + `expectNotContains(source, 'uSolid')` + "NO calibration uniform" | `surfaceLaw.test.ts:307-383` | Q2b replaces the pick entirely and ADDS a study uniform — these pins retire deliberately, not silently |
| Surface gather declares `uPaper` (sampler ban carve-out) | `scattering.test.ts` (~955) | No change needed; the ban is on `BRISTLE_GATHER` — a display-side `uMarker` is not covered by it |
| Preset bag `emboss: 2, textureId: null`, "binds exactly the four bundled Wootha tips and clears the THREE procedural ones", `'Solid Bristle is procedural'` pin | `brushes.test.ts:598-652` | textureId default change flips all three |
| App bag → `aquarelleSelectedTextureId` equality | `aquarelleBrushDefaults.test.ts:368` | The bag's textureId is the new default — pin updates |
| Manifest count/order/first-entry/loaded/maskEntries = 22 | `builtinBrushTips.test.ts:96-113,122,142` | 22 → 23 + first-entry literal (slug order makes bristle-solid first) |
| `surfaceLaw` set at `beginBristles` / cleared in `clear`+`resetSheet` / restored in `restoreSheet` | `Engine.ts:4119-4126,2730-2781,1708-1726` | Replace with marker lifecycle; every abandonment path must discard, every snapshot must carry |

Other risks: unit 14 assumption (F2); `commitLayer`'s expanded rect + `touch(expanded, false)` means the marker stamp must cover the same expanded rect or blur spill re-lights unmarked pixels (and must be in the undo snapshot); exports share `drawDisplay` (no target guard on the surface pick), so the blended program serves live and capture identically — that is how live-committed parity holds by construction; document-recreate (`applyWhole`) must clear/restore the marker or a recreated doc resurrects old surface regions.

## Common Pitfalls

1. **Weighting `shade` but not its consumers.** Normalizing `shade = mix(neutral, study, m)` is not enough: hueTint's `shade < 1` branch, `paperTint`'s `-0.25*occ*uLightIntensity`, and glint's `coverRead` all read data that exists on unmarked texels. Gate hueTint by `m > 0`; multiply the paper/occlusion and glint terms by `m`.
2. **LINEAR marker filtering.** Feathering across the marker boundary re-lights unmarked texels a few px beyond every solid stroke — use NEAREST (lastTouch precedent).
3. **Growing two of the three undo lists.** `coverageLifecycle.test.ts` states the law in its arithmetic: formats === snapshotLayers === travel pool-0. Miss one and undo copies the wrong layer silently.
4. **Forgetting the direct deposit path.** Solid Bristle at Opacity 100 / Edge blur 0 never opens the stroke layer; a marker stamped only in `mergeStrokeLayer` leaves the most common stroke unstamped.
5. **Baking the mean alpha into the mask.** The 32.3 mean is 12.4 % coverage × near-solid dots; a globally dimmed mask is erased by the `uRough * 0.45` smoothstep carve (dots must clear ~0.68 at roughness 0.4).
6. **Manifest order.** Slug lexicographic is pinned; `bristle-solid` becomes the first entry — a generator appending at the end fails the sorted-list pin, and an app test with `tips[0] = wootha-002` fails.
7. **Keeping the clamp at [0.55, 1.45].** Re-checking UAT's failure: with the reference gain 1.0 the d1 p95 saturates at 431 ulps — widening the clamp is a precondition for monotonicity, not a polish.
8. **Treating `surfaceLaw` as the marker.** The boolean is per-sheet state; the marker is per-texel. Keeping both invites the exact Q2 defect back through a stale flag on restore.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Negative Emboss (signed −100..100 bag, erase-emboss contexts) should yield gain 0 (no surface response) rather than an inverted surface | F3 | The erase-emboss gesture would darken the surface — needs an artist ruling at plan time |
| A2 | Glint should follow the marker and the gain (the ruling names only "the paper term") | F2/F3 | A visible shine mismatch on solid strokes at low Emboss |
| A3 | Exact widened clamp bounds for `studyShade` are Discretion | F3 | Monotonicity re-fails UAT |
| A4 | WebGL2 guarantees ≥ 16 fragment texture units so unit 14 is free | F2 | Runtime check needed; engine already binds 14 units on the layer path, so risk is low |
| A5 | The 512×512 mask maps the 474×910 reference by preserving lane count (7) and dots-per-column (16), rescaling sizes per axis | F4 | Wrong duty/pitch in document space; corrected by the tipLaw bars |
| A6 | Mask dots should be near-full alpha inside lanes (derived from the smoothstep threshold) | F4 | Dots vanish or smear under roughness |
| A7 | The live layer may key its surface variant on the active brush id (per-stroke, not sheet-sticky) while committed display blends by the marker | F1/F2 | Live-committed parity drift at stroke end |
| A8 | Capture during an open stroke layer is not exercised (commit precedes any capture) | F1 | A capture taken mid-stroke shows the pre-stamp look |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node + the existing probe harness (`probe/medium-engine/run.mjs`) | tipLaw sweep, compare baselines | ✓ (used by 261206-bz1 this week) | repo-local | — |
| vitest (non-watch only — CLAUDE.md rule) | engine + app pins | ✓ | repo-local | — |
| ImageMagick (`build-brush-tips.ts`) | NOT needed — the new mask is generated directly | — | — | committed Node generator |

## Validation Architecture

| Property | Value |
|----------|-------|
| Framework | vitest (never watch) |
| Quick run | `pnpm --filter efx-motion-editor exec vitest run <file>` |
| Full suite | `pnpm --filter efx-motion-editor exec vitest run` (config `test_command`) |

Phase requirements → gates: existing-brush byte identity → `compare.mjs` committed baselines (every digest + FIELDS, incl. `digestRelief`); mixed-sheet isolation → new marker scenario capture (committed baseline of a mixed sheet, unmarked-texel identity measured); Emboss monotonicity → `surfacePrecisionReport` d1/d2 ulps at `--emboss 0/1/2/5`; BEAD-GONE / CONTINUITY / ACROSS → `tipLaw.mjs --brush bristle-solid --texture wc/default-bristle-solid`; determinism → repeated captures vs baseline; live↔committed parity → **new** same-session live-vs-committed comparison (`compare.mjs --other`); Studio UAT → the spike-012 magenta sweep (human gate).

**Wave 0 gaps:** the mixed-sheet identity capture + bar, the live-committed parity capture + bar, and the Emboss-monotonicity assertion thresholds do not exist yet; the vitest pin updates (F6 table) must land with the code they pin.

## Security Domain

Not applicable — no new input surface, network or filesystem I/O; the only new artifact is a committed 262,144-byte asset and a build-time generator script.

## Sources

### Primary (read verbatim this session)
- `packages/efx-watercolor/src/playground/Engine.ts` — layer state, history lists, capture/restore, drawDisplay, deposit paths (line ranges cited inline)
- `packages/efx-watercolor/src/playground/shaders.ts` — surface/neutral display blocks, exports, gather variants, frozen tipMask
- `packages/efx-watercolor/src/playground/bristles.ts`, `brushes.ts`, `params.ts`, `brushBridge.ts`, `gl.ts`
- `packages/efx-watercolor/src/brushes/deriveMask.ts`; `scripts/build-brush-tips.ts`
- `app/src/assets/brush-tips/manifest.json`; `app/src/stores/builtinBrushTips.ts` (+ test); `aquarelleParamVisibility.ts`; `aquarelleRecordState.ts`; `aquarelleBrushDefaults.test.ts`
- `packages/efx-watercolor/probe/medium-engine/{tipLaw.mjs,run.mjs,compare.mjs,probe.ts}`
- `.planning/quick/261206-gjh-.../261206-gjh-CONTEXT.md`; `.planning/quick/261206-dui-.../261206-dui-SUMMARY.md`; `SPECS/v2.2.0-medium-engine/GSD-QUICKS-SOLID-BRISTLE.md`; `.planning/quick/261206-bz1-.../261206-bz1-SUMMARY.md`

### Secondary
- `Skill("efx-studio-paint")`, `Skill("spike-findings-efx-motion-editor")` — application laws and measured harness idioms (loaded earlier in this session)

## Metadata

**Confidence breakdown:**
- Integration points / marker sites: HIGH — every site read verbatim, pins quoted
- Display blend: HIGH on the study terms and their hazards; MEDIUM on the final blend shape (Discretion)
- Emboss chain: HIGH — row→param→uniform→constant path fully traced
- Mask format/registry: HIGH on format and registry; MEDIUM on the statistic→mask-space mapping (A5)
- Probe gates: HIGH on tipLaw bars and instruments; the parity/cost bars must be declared

**Research date:** 2026-12-06
**Valid until:** 2027-01-05 (stable engine internals; re-check if 261206-gjh is planned after other quick tasks touch `Engine.ts` layer state or `shaders.ts` display generators)
