# Phase 67: Relief, Grain & Light Response - Pattern Map

**Mapped:** 2026-12-19
**Files analyzed:** 22
**Analogs found:** 22 / 22 (19 exact in-place, 3 role-match; 3 rows conditional on Claude's Discretion)

> **Anchor drift found in CONTEXT.md (verified against the live tree):**
> - CONTEXT line 128 calls `packages/efx-watercolor/src/payload/codec.ts` "AQTL payload codec (tag 3 / binary v8)". Two corrections: (1) the **AQTL binary codec is `app/src/components/physic-paint/performance/scriptTimelineCodec.ts`** — live version is **v9** (`SCRIPT_TIMELINE_BINARY_VERSION = 9`, read `Set([3..9])`; v8 is the blend-less predecessor, v9 added the photo blend byte in quick 261218-vgz). A new photo-event field bumps **v9 → v10**. (2) `packages/efx-watercolor/src/payload/codec.ts` is the **JSON payload codec** (`AQUARELLE_SCHEMA_VERSION = 1`); its photo arm delegates to `isAquarellePhotoEvent` / `clonePhotoEvent` in `photoEvent.ts`, so it needs no edit for a new photo field.
> - CONTEXT line 133 gives the Reference Paint call site as `~11217`; live line is **`PhysicsPaintStudio.tsx:11330`**.
> - CONTEXT line 124 says `reliefSmoothFS`/`reliefScratch` "to be replaced by erosion" — see Engine section for every removal site, including an exact-string test pin in `underlayPickup.test.ts:294` (not just `relief.test.ts`).
> - All paths below were verified git-tracked (`git ls-files`); none are gitignored install/runtime mirrors.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|-------------------|------|-----------|----------------|---------------|
| `packages/efx-watercolor/src/playground/shaders.ts` | shader module | transform (render) | itself: `reliefFS` 101–133, emboss block 3549–3589, `${glint}` 3646–3658 | exact (in-place) |
| `packages/efx-watercolor/src/playground/Engine.ts` | engine service | streaming/batch GPU passes | itself: `drawRelief` 4716–4723, `reliefErode` 4768–4775, `drawDisplay` 6465–6479 | exact (in-place) |
| `packages/efx-watercolor/src/playground/emboss.test.ts` | test | source-scan | itself: helpers 47–106, emboss pins 112–231 | exact (in-place) |
| `packages/efx-watercolor/src/playground/relief.test.ts` | test | source-scan | itself: smoothing pins 644–759 to rewrite | exact (in-place) |
| `packages/efx-watercolor/src/payload/photoEvent.ts` | model (event contract) | transform/serialization | itself: `AquarellePhotoEvent` 45–66, guard 98–119, factory 125–195, clone 198–218 | exact (in-place) |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | codec | binary serialization | itself: version law 124–139, `encodePhoto` 981–1031, `decodePhoto` 1413–1457 | exact (in-place) |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | store recorder | event-driven | itself: `recordAquarellePhotoPlacement` 3562–3598 | exact (in-place) |
| `packages/efx-watercolor/src/bake/aquarelleBake.ts` | bake service | batch | itself: options seam 206–213, `captureFrameWithCoverage` 361–373, call sites 1081 / 1100 / 1302 | exact (in-place) |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | adapter | file-I/O (export) | itself: `captureCoverageFrame` 821–832 | exact (conditional on a relief capture seam) |
| `packages/efx-paint-host/src/script/payload.ts` + `packages/efx-paint-host/src/animation/types.ts` | contract type | adapter seam | `captureCoverageFrame?` at `types.ts:121` | role-match (conditional, same seam) |
| `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` | utility/service | pixel transform | itself: `combinePhotoByCoveragePixels` 160–212, `createAquarellePhotoCompositor` 367–434 | exact (in-place) |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` | controller | wiring | itself: compositor wiring 2721–2726, 4338–4343 | exact (in-place) |
| `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts` | test | pure-pixel | itself | exact (in-place) |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts` | test | codec round-trip | itself | exact (in-place) |
| `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` | controller hook | signals | itself: ports 44–61, `commitOpacity` 180–182, `commitBlendMode` 235–240 | exact (in-place) |
| `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` | component | UI request-response | itself: Compositing accordion 479–549 | exact (in-place) |
| `app/src/efx-paint/document/efxPaintDocument.ts` | model | document schema | itself: `PhotoReferenceTrack` 179–188, optional-additive `light?` 263–271 | exact (conditional: draft carried on the track) |
| `app/src/efx-paint/document/efxPaintDocumentParsers.ts` | parser | fail-closed parse | itself: `PHOTO_REFERENCE_KEYS` 115, `parsePhotoReferenceTrack` 438–477 | exact (conditional: draft on the track) |
| `app/src/stores/efxPaintStore.ts` | store | mutation setter | `setDocumentLight` 1102–1136 | role-match (conditional: draft on the track) |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | component handler | request-response | itself: `recordAquarellePhotoPlacement` call 11330–11344 | exact (in-place) |
| `app/src/stores/imageStore.ts` | store | asset lookup | itself: `decalSets` 42, `decalSetToLibraryRef` 48–59, `toMceDecalSets` 214–230 | exact (in-place) |
| `app/src/stores/physicPaintStore.ts` | store | pure map lookup | itself: `getReferenceSourceBytes` 4213–4215, `getDecodedImage` 4227–4229 | role-match (Height-asset read path) |

---

## Pattern Assignments

### `packages/efx-watercolor/src/playground/shaders.ts` (shader module, transform/render)

**Analog:** itself — in-place law change. Four exports share `displaySource` (3888–3915): `displayFS`, `displayLayerFS`, `displaySurfaceFS`, `displaySurfaceLayerFS`.

**`reliefFS` — KEEP, reuse for erosion (D-14, 101–133).** The footprint mirrors `stampFS` exactly; Engine has a test that the uniform sets stay in lockstep. The erosion reuses it with a negative `uAmount`; its tooth gate (line 131) stays — it is a different law from the new PROJ-15 tooth term (D-06).
```glsl
export const reliefFS = `${HEADER}
layout(location=0) out vec4 o0;
uniform sampler2D uTip, uPaper;
uniform float uAspect, uRadius, uTipAspect, uRound, uGrain, uGrainThr;
uniform float uRough, uJitter;
uniform float uTipRotation;
uniform vec2 uPoint, uAxis;
uniform float uAmount;
void main(){
  ...
  float h = texture(uPaper, vUv).g;
  f *= mix(1.0, smoothstep(uGrainThr - 0.08, uGrainThr + 0.08, h), uGrain);
  o0 = vec4(uAmount * f);
}`;
```
(lines 101–133; `h = texture(uPaper, vUv).g` at 130, gate at 131, `o0 = vec4(uAmount * f)` at 132)

**`reliefSmoothFS` — REMOVE (D-12; lines 162–187).** The 5-tap pair-symmetric diffusion being superseded; comment block 135–161 explains the law and its "conservative diffusion" constraint (also superseded by D-15). Delete the export and every reference (Engine program registration + pins below).

**Emboss block in `displaySource` — the core law to rework (PROJ-14/15/17; lines 3549–3589).** Current neutral path (shared by all four display variants):
```glsl
    `  float shade = 1.0;
  {
    float c = ${reliefAt('uv')};
    if (c > 0.0){
      float l = ${reliefAt('uv - vec2(uTexel.x, 0.0)')}, r = ${reliefAt('uv + vec2(uTexel.x, 0.0)')};
      float b = ${reliefAt('uv - vec2(0.0, uTexel.y)')}, t = ${reliefAt('uv + vec2(0.0, uTexel.y)')};
      vec3 n = normalize(vec3((l - r) * uReliefBump, (b - t) * uReliefBump, 1.0));
      vec3 L = normalize(vec3(
        cos(uLightElevation) * cos(uLightAzimuth),
        cos(uLightElevation) * sin(uLightAzimuth),
        sin(uLightElevation)));
      float litDelta = uLightIntensity * (dot(n, L) - L.z) * uReliefBump * EMBOSS_GAIN;
      float specGate = smoothstep(EMBOSS_SPEC_DEPTH_LO, EMBOSS_SPEC_DEPTH_HI, c);
      float specDelta = uLightIntensity * uReliefBump * specGate * EMBOSS_SPEC_GAIN *
        max(pow(max(dot(n, uSpecHalf), 0.0), EMBOSS_SPEC_GLOSS) - pow(uSpecHalf.z, EMBOSS_SPEC_GLOSS), 0.0);
      shade = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.0, EMBOSS_SHADE_MAX);
    }
  }`;
```
What changes here per D-16/D-17/D-18/D-20/D-22:
- **Stride (D-18):** the five `reliefAt(uv ± vec2(uTexel.x|y, 0))` taps become stride 2–3 texels (`uTexel.x * STRIDE`); a flat field still gives exactly `n = (0,0,1)` because the taps cancel.
- **Shadow floor (D-17):** `shade = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.35, EMBOSS_SHADE_MAX)` (constant is Claude's Discretion; start 0.35).
- **Lambert (D-20):** keep exactly `dot(n, L) - L.z` — do NOT rewrite as `dot(n, L)`; the `- L.z` subtraction is what makes a flat field exactly neutral at any intensity. No extra gain knob.
- **Additive crest glint (D-16):** move the sheen out of the multiplicative `shade` into a true additive highlight composited on top of the shaded colour (the `${glint}` route below), keeping the `(1.0 - uFlat)` gate and the CPU-built `uSpecHalf` so a flat field / intensity 0 / bump 0 / `uFlat` 1 is still exact zero.
- **`reliefAt` helper (3399–3402)** — the layer-aware thickness reader; a decal relief deposited into the relief field is shaded through this same read with no new emboss input:
```ts
  const reliefAt = (uv: string) =>
    layer
      ? `texture(uRelief, ${uv}).x + (uBlurOn > 0.0 ? lateralWeight(uEdgeFade) * slbProduct(uLayerRelief, uLayerCover, ${uv}).x : layerAeff * texture(uLayerRelief, ${uv}).x)`
      : `texture(uRelief, ${uv}).x`;
```

**Additive glint precedent (D-16) — `${glint}` (3646–3658, surface-only today):**
```glsl
  const glint = surface
    ? `
  {
    float covT = ${coverRead};
    float specT = max(0.0, pow(max(dot(nSurf, uSpecHalf), 0.0), 33.0) - pow(uSpecHalf.z, 33.0));
    col += solidW * uSolidGain * uLightIntensity * specT * uSolidGloss * 0.32 * covT * vec3(1.0, 0.98, 0.94) * (1.0 - uFlat);
  }`
    : '';
```
Insertion point is **line 3868**, after the paper multiply (`vec3 col = litLinear * paperCol;` at 3867). The surface path's own study shade (`studyShade` 3544–3547) and `hueTint` (3597–3610) must stay untouched.

**Shade application (3790–3792) and neutral line (3866):**
```glsl
  vec3 tSrgb = toSRGB(rgb);
  float tMin = min(min(tSrgb.r, tSrgb.g), tSrgb.b);
  vec3 lit = vec3(tMin) + (tSrgb - vec3(tMin)) * shade;
  ...
  vec3 litLinear = shade == 1.0 ? rgb : fromSRGB(lit);
  vec3 col = litLinear * paperCol;
${glint}
```

**Uniforms/constants (3662–3703):** `uniform sampler2D uRelief` at 3663 (comment "Phase 64: paint thickness field (one channel)"), `uCover` at 3664; constants at 3695–3703:
```glsl
const float EMBOSS_SPEC_GAIN = 1.0;
const float EMBOSS_SPEC_GLOSS = 16.0;
const float EMBOSS_SPEC_DEPTH_LO = 0.05;
const float EMBOSS_SPEC_DEPTH_HI = 0.35;
```
`EMBOSS_GAIN` is 2.3 (documented at 3530-ish area / skill), `EMBOSS_SHADE_MAX` 1.5, `RELIEF_BUMP` lives in Engine (`const RELIEF_BUMP = 1.0`, Engine.ts:338).

**Shared thickness-gated tooth term (D-06, PROJ-15) — no existing analog.** It must be ONE GLSL expression shared by brush deposits and the decal deposit; the input is the accumulated composite above the paper (coverage/transmittance). Existing paper `g` reads to copy the sampling style:
- `float h = texture(uPaper, vUv).g;` (reliefFS line 130)
- granulation: `float gran = 1.0 + uGranulation * (0.5 - paper.g) * 2.2;` (~3767)
- `paper.g − 0.5` is the shading term for paper height (~0.5 mid).
The decal tooth term itself (D-04) is `w · (uPaper.g − 0.5)` with **w = 0.25**, inside the placement mask (mask law in Pattern Assignments for the decal compositor below).

**Exports (3888–3915) — no new export unless a decal-relief deposit program is added** (`displaySurfaceFS` comment at 3898–3908 notes the surface program declares `uMarker`/`uSolidGain` on top of displayFS's exact uniform set).

---

### `packages/efx-watercolor/src/playground/Engine.ts` (engine service, streaming/batch GPU passes)

**Analog:** itself.

**Program registry — new programs go OUTSIDE the pinned twenty-three-program literal.** `this.programs.relief` is inside the literal (1115); `reliefSmooth` was registered beside it at 1188 (outside) — `relief.test.ts:644–650` pins this:
```ts
  it('registers reliefSmooth outside the pinned twenty-three-program literal', () => {
    expect(ENGINE_SOURCE).toContain('this.programs.reliefSmooth = this.g.program(S.reliefSmoothFS);')
    const literal = sliceBetween(ENGINE_SOURCE, 'this.programs = {', '};')
    expect(literal).not.toContain('reliefSmooth')
    // The literal keeps the shipped pair that closes it.
    expect(literal).toContain('coverMask: this.g.program(S.coverMaskFS),')
  })
```
A new decal-relief deposit program (if shader-side) must be registered the same way: `this.programs.<name> = this.g.program(S.<name>FS);` outside the literal; `programs.relief = program(S.reliefFS)` (1115) and `programs.reliefSmooth = program(S.reliefSmoothFS)` (1188, to remove).

**Erosion branch in `stamp()` — replace smoothing (D-12/D-13/D-14; lines 4383–4390):**
```ts
      case 'brush': {
        // 261128-pfd: a Cmd-held stroke SMOOTHS the existing thickness and
        // paints nothing. The branch is the case's FIRST statement, so no
        // brush state is read and no bristle set is seeded.
        if (s.smoothRelief) {
          const rate = RELIEF_SMOOTH_RATE * (moving ? 1 : clamp(dt * 8, 0, 1));
          this.eachDab(s, x, y, r, (dx, dy, dr) => this.reliefSmoothDab(dx, dy, dr, rate));
          break;
        }
        const b = this.brush;
```
Rewrite the body to a negative-`reliefFS` erosion (the `reliefErode` blend below) through `eachDab`, staying the FIRST statement of the case (the test at relief.test.ts:722–746 pins it precedes `const b = this.brush;` and `isBristleResponse(b)` and reaches no ink/coverage call). Strength follows the brush Emboss amount/pressure (D-13).

**Deposit / erode draw pair (D-14):** `drawRelief` 4716–4723 binds `programs.relief` and `uAmount`:
```ts
  private drawRelief(amount: number, x: number, y: number, r: number, angle: number, grain: number, grainThr: number, b: Brush = this.brush, rect = this.stampRect(x, y, r, this.dw, this.dh, 1.5), rough: number = b.roughness ?? 0, jitter: number = b.stampJitter ?? 0) {
    const { gl, g } = this;
    const p = this.programs.relief;
    p.bind();
    this.bindFootprint(p, x, y, r, angle, 0, grain, grainThr, b, rough, jitter);
    gl.uniform1f(p.u.uAmount, amount);
    g.draw(this.relief, rect);
  }
```
Additive deposit (`brushRelief`, 4726–4733) uses `FUNC_ADD` + `blendFunc(gl.ONE, gl.ONE)`. Erosion (`reliefErode`, 4768–4775) uses `FUNC_ADD` + `blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR)` (destination minus mask):
```ts
  private reliefErode(x: number, y: number, r: number, angle: number, amount: number, grain: number, grainThr: number) {
    const { gl } = this;
    gl.enable(gl.BLEND);
    gl.blendEquation(gl.FUNC_ADD);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_COLOR);
    this.drawRelief(amount, x, y, r, angle, grain, grainThr);
    gl.disable(gl.BLEND);
  }
```
The bristle mirrors are `bristleReliefPass` (4744–4758) and `bristleReliefErode` (4782–4793) — both via `gatherProgram('bristleRelief')`. The `reliefErode` blend clamps at 0 for free (destination is non-negative; `ONE_MINUS_SRC_COLOR` never goes below 0), satisfying D-13's "clamped at c = 0".

**Smoothing removal sites (all must go with the law):**
- constants `RELIEF_SMOOTH_KERNEL = 3` (383), `RELIEF_SMOOTH_RATE = 0.3` (392), `RELIEF_SMOOTH_DEADBAND = 1e-4` (398);
- field `private reliefScratch: Target | null = null;` (declared once; pinned by relief.test.ts:653);
- `this.programs.reliefSmooth = this.g.program(S.reliefSmoothFS);` (1188);
- `ensureReliefScratch` (4802–4808) and `reliefSmoothDab` (4822–4847);
- the two `this.reliefScratch = null;` lines beside `forgetLayer()` in `createDocument` and `restore` (the exact triple is pinned by **both** `relief.test.ts:672–692` and **`underlayPickup.test.ts:294`**: `this.forgetLayer();\n    this.reliefScratch = null;\n    this.g.disposeTargets();` — removing the field also updates that pin to the two-line form).

**Relief field persistence (relevant to the decal deposit):** the relief target is `R16F` (target at ~1255); `captureWhole` reads `relief: read(this.relief.views[0], 1)` (1957) and `uploadWhole` writes it back (1988); resized-document copies preserve it. A decal relief deposited into `this.relief` before capture therefore flows into committed snapshots for free.

**Light uniforms — `drawDisplay` (6465–6479), unchanged by D-21 except any new uniform:**
```ts
    gl.uniform1i(p.u.uRelief, g.bindTex(7, this.relief.tex[0]));
    gl.uniform1i(p.u.uCover, g.bindTex(8, this.cover.read.tex[0]));
    ...
    const lightAz = (this.light.azimuth * Math.PI) / 180;
    const lightEl = (this.light.elevation * Math.PI) / 180;
    gl.uniform1f(p.u.uLightAzimuth, lightAz);
    gl.uniform1f(p.u.uLightElevation, lightEl);
    gl.uniform1f(p.u.uLightIntensity, this.light.intensity);
    gl.uniform1f(p.u.uReliefBump, RELIEF_BUMP);
    const lx = Math.cos(lightEl) * Math.cos(lightAz);
    const ly = Math.cos(lightEl) * Math.sin(lightAz);
    const lz = Math.sin(lightEl);
    const hLen = Math.hypot(lx, ly, lz + 1);
    gl.uniform3f(p.u.uSpecHalf, lx / hLen, ly / hLen, (lz + 1) / hLen);
```
`uFlat` at 6446; `uRef` sampler at 6453; `uUnderlay` at 6462. `setLight` 2708–2720 / `getLight` 2723; `DEFAULT_LIGHT = { azimuth: 125, elevation: 75, intensity: 2 }` at 225 (D-21 unchanged). `exportCanvas('coverage')` is the existing raster-export seam used by the adapter (see engineAdapter section).

---

### `packages/efx-watercolor/src/playground/emboss.test.ts` (test, source-scan)

**Analog:** itself — the canonical source-scan test style for this repo (vitest has no WebGL2).

**Helpers (lines 42–106) — copy verbatim for any new shader pin:**
```ts
const HERE = dirname(fileURLToPath(import.meta.url))
const ENGINE_SOURCE = readFileSync(resolve(HERE, 'Engine.ts'), 'utf8')
const SHADERS_SOURCE = readFileSync(resolve(HERE, 'shaders.ts'), 'utf8')
...
function sliceBetween(source: string, startAnchor: string, endAnchor: string): string { ... }
function shaderSource(name: string): string {
  if (name === 'displayFS') return displayFS
  const decl = SHADERS_SOURCE.indexOf(`export const ${name} = `)
  ...
}
function uniformNames(source: string): string[] { ... }
function samplerNames(source: string): string[] { ... }
function expectContains(source: string, needle: string): void { ... }
function expectNotContains(source: string, needle: string): void { ... }
function expectMatches(source: string, pattern: RegExp, label: string): void { ... }
```
Header comment 1–34 lists the eight pinned laws; the byte-level neutral proof lives in `packages/efx-watercolor/probe/medium-engine` against `baselines/neutral-identity.json`. Pins to update for PROJ-14/17: emboss block pins 112–231 (`float c = texture(uRelief, uv).x;`, the one-texel taps, `- L.z`), specular sheen pins 237–304, engine light state pins 310–411 (DEFAULT_LIGHT, setLight), barrel exports 417–422.

---

### `packages/efx-watercolor/src/playground/relief.test.ts` (test, source-scan)

**Analog:** itself — 779 lines. Current pins to rewrite (D-12 replaces smoothing):
- `registers reliefSmooth outside the pinned twenty-three-program literal` (644–650) — replace with the removal assertion + the new program's outside-the-literal pin (if a new program is added).
- `declares one lazy document-sized scratch...` (652–670) and `nulls the scratch beside forgetLayer()...` (672–692) — delete with the scratch (and see `underlayPickup.test.ts:294`).
- `smooths one dab...` (694–720), `routes a smoothing stroke into the diffusion branch before any brush work` (722–746), `draws no entropy of its own` (748–752) — rewrite for the erosion branch (negative `uAmount`, `reliefErode` blend, first-statement placement, no pigment tokens, no `this.rng(`/`Math.random`).
- `latches smoothRelief at pointerdown and threads it through scriptBegin and onStrokeEnd` (754–759) — KEEP (flag chain repurposed, same bit):
```ts
  it('latches smoothRelief at pointerdown and threads it through scriptBegin and onStrokeEnd', () => {
    const pointerdown = sliceBetween(ENGINE_SOURCE, "on(c, 'pointerdown', e => {", "on(c, 'pointermove', e => {")
    expect(pointerdown).toContain("const smoothRelief = e.metaKey && tool === 'brush';")
    expect(pointerdown).toContain('smoothRelief,')
```
Existing reliefFS pins (uniform set lockstep with stampFS, deposit/erode blend paths) stay.

---

### `packages/efx-watercolor/src/payload/photoEvent.ts` (model, transform/serialization)

**Analog:** itself — add `reliefDepth` beside `opacity`/`blendMode` following the exact four-place pattern (interface → guard → factory → clone).

**Interface (45–66):**
```ts
export interface AquarellePhotoEvent {
  kind: 'photo'
  tick: number
  recordedOrder: number
  photoId: number
  playFrame: number
  keyId: string
  sourceRef: string
  transform: AquarellePhotoTransform
  /** Placement opacity, 0..1. */
  opacity: number
  /** Project width at record time — bake derives zoom = width / projectWidth. */
  projectWidth: number
  /** Blend mode of the placement against the sheet. */
  blendMode: AquarellePhotoBlendMode
}
```

**Guard (98–119) — validation style to copy:**
```ts
export function isAquarellePhotoEvent(value: unknown): value is AquarellePhotoEvent {
  ...
  const opacity = v['opacity']
  if (!isFiniteNumber(opacity) || opacity < 0 || opacity > 1) return false
  const projectWidth = v['projectWidth']
  if (!isFiniteNumber(projectWidth) || projectWidth <= 0) return false
  if (!isPhotoBlendMode(v['blendMode'])) return false
  // D-16: no pts, no brush fields on a photo placement event.
  if ('pts' in v || 'brushId' in v || 'brush' in v || 'tool' in v) {
    return false
  }
  return true
}
```

**Factory (125–195) — named `RangeError` doors, then a field-by-field copy:**
```ts
export function createPhotoEvent(input: AquarellePhotoEventInput): AquarellePhotoEvent {
  if (!isNonNegativeInteger(input.tick)) {
    throw new RangeError('createPhotoEvent: tick must be a non-negative integer')
  }
  ...
  const opacity = input.opacity
  if (!isFiniteNumber(opacity) || opacity < 0 || opacity > 1) {
    throw new RangeError('createPhotoEvent: opacity must be a finite number within 0..1')
  }
  ...
  if (!isPhotoBlendMode(input.blendMode)) {
    throw new RangeError(
      'createPhotoEvent: blendMode must be one of normal, screen, multiply, overlay, add',
    )
  }
  return { kind: 'photo', tick: input.tick, ..., opacity, projectWidth, blendMode: input.blendMode }
}
```
**Clone (198–218)** copies every field explicitly — add `reliefDepth` there too. `PHOTO_BLEND_MODES`/`isPhotoBlendMode` (29–39) is the union-validation pattern if depth is an enum; depth is a finite number in 0..1 (D-03), so reuse the opacity-style check. Default when absent (pre-v10 decodes / legacy JSON): `1` (D-02 default ON at 100% when a Height asset exists) or `0` neutral — planner picks per codec default; the decoder must supply a concrete default because `isAquarellePhotoEvent` will require the field (or make it optional with a default like payload parsers do at `blendMode`).

**Note:** `packages/efx-watercolor/src/payload/codec.ts` photo arm delegates (`isPhotoEventShape`→`isAquarellePhotoEvent`, `clonePhotoForWire`→`clonePhotoEvent`), so no direct edit is expected there; its `isStrokeShape` smoothRelief guard at 139–142 (`present must be true`) is unchanged.

---

### `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` (codec, binary serialization)

**Analog:** itself — AQTL v9. Bump to **v10** for the depth field.

**Version law comment (124–139) and constants (163–175):**
```ts
//  VERSION LAW: v9 is the ONE encoded version. The decoder reads v3..v9:
//  v8 is the blend-less predecessor whose only wire difference is the absent
//  photo blend byte after projectWidth — a v8 photo decodes as blendMode
//  normal (quick 261218-vgz); ...
export const SCRIPT_TIMELINE_BINARY_VERSION = 9;
const SCRIPT_TIMELINE_BINARY_READ_VERSIONS = new Set([3, 4, 5, 6, 7, 8, 9]);
```
Update both (10 / `Set([3..10])`) and append a sentence to the version-law comment: v9's wire difference is the absent relief-depth value after the blend byte, decoded with the default.

**`encodePhoto` (981–1031) — wire order is the body:**
```ts
  writer.u32(assertUint(event.tick, 'photo.tick'));
  writer.f64(assertFinite(event.recordedOrder, 'photo.recordedOrder'));
  writer.u32(assertUint(event.photoId, 'photo.photoId'));
  writer.u32(assertUint(event.playFrame, 'photo.playFrame'));
  writer.string(event.keyId, 'photo.keyId');
  writer.string(event.sourceRef, 'photo.sourceRef');
  writer.f64(x);
  writer.f64(y);
  writer.f64(scaleX);
  writer.f64(scaleY);
  writer.f64(rotation);
  writer.f64(event.opacity);
  writer.f64(event.projectWidth);
  writer.u8(blendCode);
```
Append the depth after `blendCode` (f64 for a 0..1 or 0..100 value, validated like `opacity` — the RangeError style here is `fail('invalid-value', 'photo.opacity must be a finite number within 0..1')` at 988–995).

**`decodePhoto` (1413–1457) — the version-aware branch is the exact precedent for v10 defaults:**
```ts
function decodePhoto(reader: BinaryReader, version: number): AquarellePhotoEvent {
  ...
  const opacity = assertFinite(reader.f64(), 'photo.opacity');
  const projectWidth = assertFinite(reader.f64(), 'photo.projectWidth');
  const blendMode: AquarellePhotoBlendMode =
    version >= 9 ? photoBlendModeFromCode(reader.u8()) : 'normal';
  if (keyId.length === 0) { fail('invalid-value', 'photo.keyId must be a non-empty string'); }
  ...
  return { kind: 'photo', tick, recordedOrder, photoId, playFrame, keyId, sourceRef,
    transform: { x, y, scaleX, scaleY, rotation }, opacity, projectWidth, blendMode };
}
```
Add `const reliefDepth = version >= 10 ? assertFinite(reader.f64(), 'photo.reliefDepth') : <default>` and include it in the returned object; validate range the same way (`opacity < 0 || opacity > 1` → fail, 1438–1440).

**`smoothRelief` bit — unchanged (D-12 repurposes semantics, not the wire):**
```ts
// quick 261128-pfd: the Cmd-held relief-only smoothing marker. Bit-only —
// NO payload byte follows, exactly like DRAWN: the bit IS the whole marker.
const VECTOR_FLAG_SMOOTH_RELIEF = 1 << 7;
```
set at 755 (`if (engine.smoothRelief === true) flags |= VECTOR_FLAG_SMOOTH_RELIEF;`), read at 1212 (`if ((flags & VECTOR_FLAG_SMOOTH_RELIEF) !== 0) result.smoothRelief = true;`). No change needed; comments only if the planner wants the semantics renamed in prose (do NOT rename the field — the flag chain, schema guard and duplicate projection all read `smoothRelief`).

---

### `app/src/components/physic-paint/view/aquarelleRecordState.ts` (store recorder, event-driven)

**Analog:** itself — `recordAquarellePhotoPlacement` is the exact insert point.

```ts
/** Input for one recorded photo placement (D-04). */
export interface AquarellePhotoPlacementInput {
  playFrame: number
  keyId: string
  sourceRef: string
  transform: AquarellePhotoTransform
  opacity: number
  projectWidth: number
  blendMode: AquarellePhotoBlendMode
}

export function recordAquarellePhotoPlacement(
  input: AquarellePhotoPlacementInput,
): AquarellePhotoEvent {
  const tick = Math.max(0, Math.trunc(aquarelleRecordClock()));
  const recordedOrder = Date.now();
  const event = createPhotoEvent({
    tick, recordedOrder, photoId: nextPhotoId,
    playFrame: input.playFrame, keyId: input.keyId, sourceRef: input.sourceRef,
    transform: input.transform, opacity: input.opacity,
    projectWidth: input.projectWidth, blendMode: input.blendMode,
  });
  nextPhotoId += 1;
  payloadTimeline.push(event);
  bumpAquarelleStrokesRevision();
  return event;
}
```
(lines 3562–3598; add `reliefDepth` to the input interface and pass it to `createPhotoEvent`). Siblings: `getRecordedAquarellePhotoEvents` 3601, `getAquarellePhotoEventsForFrame` 3608, `removeAquarellePhotoPlacement` 3621, `restoreAquarellePhotoPlacement` 3638.

`smoothRelief` stroke record (3173–3175) stays unchanged:
```ts
    // quick 261128-pfd: the relief-smoothing marker rides the same law — a
    // reopened Cmd-held stroke must still replay as smoothing, not as paint.
    const smoothRelief = engine.smoothRelief === true ? true : undefined;
```

---

### `packages/efx-watercolor/src/bake/aquarelleBake.ts` (bake service, batch)

**Analog:** itself — `compositePhotoPlacements` is the seam to mirror for the decal relief deposit.

**Option shape + contract (206–213):**
```ts
  compositePhotoPlacements?: (
    frame: CanvasImageSource,
    placements: readonly AquarellePhotoEvent[],
    frameIndex: number,
    width: number,
    height: number,
    coverage: CanvasImageSource | null,
  ) => CanvasImageSource | Promise<CanvasImageSource>
```
The doc comment above (195–205) states the contract to mirror: placements in timeline order, coverage raster captured at the same instant, absent → frame unchanged, **a throw fails the produce turn**.

**Same-slot capture helper (361–373) — the pattern for any new companion raster (e.g. relief):**
```ts
function captureFrameWithCoverage(adapter: EngineAdapter<AquarelleStrokePayload>): {
  frame: CanvasImageSource
  coverage: CanvasImageSource | null
} {
  const frame = adapter.captureFrame()
  let coverage: CanvasImageSource | null = null
  try {
    coverage = adapter.captureCoverageFrame?.() ?? null
  } catch {
    coverage = null
  }
  return { frame, coverage }
}
```

**Three capture sites / two compositor invocations:**
- framePromise returns `captureFrameWithCoverage(adapter)` at **1081** (variation OFF) and **1100** (variation ON);
- produce bodies destructure `{ frame: captured, coverage: capturedCoverage }` at 1113 and invoke `options.compositePhotoPlacements(frame, activePhotos, frameIndex, width, height, coverage)` at **1123–1125** (posed frames null the coverage, 1117);
- the per-stroke turn returns `captureFrameWithCoverage(adapter)` at **1302** and invokes the compositor at **1321–1323**; `placementsAtTurn` derives from `activePhotosByFrame` (**819–853**).

**Integration constraint (CONTEXT §Integration Points):** the emboss is applied by the engine at capture time (`exportCanvas('transparent')`, `light` + paper already bound by `AquarelleAdapterOptions.light`, see engineAdapter ~396). Therefore decal relief must **deposit into the engine's relief field before capture**, not be composited onto the captured frame afterwards. A new seam (e.g. `depositPhotoRelief` / `compositePhotoRelief`) sits beside `compositePhotoPlacements` and runs before `captureFrameWithCoverage` at both the 1081/1100 framePromise sites and the 1302 per-stroke site — and must keep the same never-throw/degrade contract.
`paper` is an existing bake option (174); `light` is NOT a bake option — it flows through `AquarelleAdapterOptions.light`.

---

### `packages/efx-watercolor/src/adapter/engineAdapter.ts` (adapter, file-I/O export)

**Analog:** itself — the optional seam precedent is `captureCoverageFrame` (821–832):
```ts
    captureFrame(): CanvasImageSource {
      const frame = engine?.exportCanvas('transparent') ?? canvas
      if (!frame) throw new Error('createAquarelleEngineAdapter: no canvas to capture — pass options.canvas')
      return frame as CanvasImageSource
    },
    captureCoverageFrame(): CanvasImageSource | null {
      // quick 261217-s2u follow-up (2026-12-18 UAT): the dab COVERAGE field
      // captured with the frame — the photo compositor reads it so a dab
      // REPLACES the photo by its coverage (the engine's own dab law) instead
      // of compositing the photo under the pigment.
      if (disposed || !engine) return null
      try {
        return engine.exportCanvas('coverage') as CanvasImageSource
      } catch {
        return null
      }
    },
```
`captureSheet` at 608. `light` option is applied at ~396 (`if (!injectedEngine && options.light && engine) engine.setLight({...options.light})`); `applyPaper` ~378. If the relief deposit lands engine-side (recommended by the constraint above), no new adapter seam is needed; if a raster seam is added (e.g. `captureReliefFrame`/`depositRelief`), copy the `captureCoverageFrame` shape (disposed guard + try/catch → null) and declare it optional in the host contract below.

---

### `packages/efx-paint-host/src/script/payload.ts` + `packages/efx-paint-host/src/animation/types.ts` (contract type, adapter seam — conditional)

**Analog:** the optional adapter method declaration (`animation/types.ts:121`):
```ts
  captureFrame(): CanvasImageSource
  /** Optional dab-coverage export captured with `captureFrame()` (see the script EngineAdapter). */
  captureCoverageFrame?(): CanvasImageSource | null
  dispose(): void
```
`script/payload.ts` re-exports `StudioStroke` etc. (lines 12–14) and defines the shared `EngineAdapter<P>` contract (the comment at 77–79: "ONE plug point covering both live playback and bake"). A new optional adapter method goes on both `EngineAdapter` declarations (`animation/types.ts` and `script/payload.ts` if it declares its own — verify at implementation time) with the same `?` + `| null` optional shape.

---

### `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.ts` (utility/service, pixel transform)

**Analog:** itself — pure pixel helpers + the compositor that never throws.

**`combinePhotoByCoveragePixels` (160–212)** — the LUT/precomputed linear-combine style and RangeError validation:
```ts
export function combinePhotoByCoveragePixels(
  sheetT: Uint8Array | Uint8ClampedArray,
  stampT: Uint8Array | Uint8ClampedArray,
  coverT: Uint8Array | Uint8ClampedArray,
  width: number,
  height: number,
  blendMode: AquarellePhotoEvent['blendMode'] = 'normal',
  presence: Uint8Array | null = null,
): Uint8Array {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new RangeError('combinePhotoByCoveragePixels: width and height must be positive integers.');
  }
  const byteLength = width * height * 4;
  if (sheetT.length !== byteLength || stampT.length !== byteLength || coverT.length !== byteLength) {
    throw new RangeError('combinePhotoByCoveragePixels: buffer length must equal width x height x 4.');
  }
  ...
  const { pow, sheetLinear, encode } = photoCoverCompositeLuts();
  ...
  const cov = coverT[i]; // The coverage raster carries the cover byte in red (exportCoverageCanvas).
  for (let k = 0; k < 3; k += 1) {
    const linear = sheetLinear[sheetT[i + k]] * pow[stampT[i + k] * 256 + cov];
    out[i + k] = encode[Math.min(4095, Math.max(0, Math.round(linear * 4095)))];
  }
  out[i + 3] = 255;
```

**Compositor type + deps (214–226):**
```ts
export type PhotoPlacementCompositor = (
  frame: CanvasImageSource,
  placements: readonly AquarellePhotoEvent[],
  frameIndex: number,
  width: number,
  height: number,
  coverage?: CanvasImageSource | null,
) => Promise<CanvasImageSource>;

export interface AquarellePhotoCompositorDeps {
  resolveImage: (sourceRef: string) => ReferenceStampSource | null;
}
```

**Placement stamp law (259–278) — reuse this for the relief mask (D-05):**
```ts
function composeStampBytes(resolved, width, height): Uint8Array {
  let stampT: Uint8Array = new Uint8Array(width * height * 4).fill(255);
  for (const { placement, image, zoom } of resolved) {
    const placementDraw = resolveReferenceDrawPlacement(
      placement.transform, image.width, image.height, zoom, width, height,
    );
    const stampPx = renderReferenceStampPixels(image, placementDraw, width, height);
    stampT = composeStampPixels(stampT, stampPx, width, height, placement.opacity);
  }
  return stampT;
}
```
(`composeStampPixels` is the straight-alpha source-over compositor in `app/src/components/physic-paint/roto/physicsPaintReferenceStamp.ts:93–138`: `sa = (source[i+3]/255) * clampedOpacity`, `sa === 0` leaves the destination untouched — the exact `deposit = depth · mix · source alpha · overlay opacity` mask law of D-05.)

**Never-throw compositor (367–434) — outer shape to copy for any new relief helper:**
```ts
export function createAquarellePhotoCompositor(
  deps: AquarellePhotoCompositorDeps,
): PhotoPlacementCompositor {
  return async (frame, placements, _frameIndex, width, height, coverage) => {
    if (placements.length === 0) return frame;
    if (!Number.isFinite(width) || ... ) return frame;
    try {
      const resolved = resolvePlacements(placements, width, deps.resolveImage);
      if (resolved.length === 0) return frame;
      const canvas = document.createElement('canvas');
      ...
      const ctx = canvas.getContext('2d');
      if (ctx === null) return frame;
      ctx.drawImage(frame, 0, 0, width, height);
      const imageData = ctx.getImageData(0, 0, width, height);
      ...
    } catch {
      return frame;
    }
  };
}
```
`readCoverBytes` (325–357) is the raster-read pattern (`getContext('2d', { willReadFrequently: true })` direct read, scratch draw fallback, null degrade). `resolvePlacements` 235–257 filters unresolvable images and non-positive zoom (`const zoom = width / placement.projectWidth`).

**New decal-relief helper (no exact analog — see No Analog Found):** it receives the placement list + a `resolveHeight` dep (height asset source, keyed differently from the colour `resolveImage` — see imageStore/Height asset pattern below), reads each placement's `reliefDepth`, applies the D-04/D-05/D-07 law inside the same `resolveReferenceDrawPlacement` geometry, and produces a per-placement deposit raster/bytes for the engine relief field. The `depth 0` placement and sources without a Height map must leave the relief field byte-identical (D-22/D-26).

---

### `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts` (controller, wiring)

**Analog:** itself — the same compositor wiring appears in BOTH bake paths and must stay symmetric.

Play bake (2721–2726):
```ts
      compositePhotoPlacements: createAquarellePhotoCompositor({
        resolveImage: (sourceRef) => {
          const bytes = physicPaintStore.getReferenceSourceBytes(sourceRef);
          return bytes ? physicPaintStore.getDecodedImage(bytes) : null;
        },
      }),
```
Apply bake (4338–4343): identical block inside `defaultCreateAquarelleBake(adapter, {...})`. Adapter creation at 2703–2705 (`ports.createAquarelleAdapter ? ... : await createDefaultAquarelleAdapter(size, bakePaper)`). The bake path already forwards `light` (input `light?` at 4277 / 4432–4433, forwarded at 4465; `createDefaultAquarelleAdapter` 4487–4503 takes `light` and passes it into adapter options). Any new relief seam/dep is wired in both places the same way; `ports.createAquarelleAdapter` on `PhysicsPaintRotoPlayScriptPorts` (~560) is the injection point if a port is needed.

---

### `app/src/components/physic-paint/roto/physicsPaintPhotoPlacementBake.test.ts` (test, pure-pixel)

**Analog:** itself — test the new relief helper here following the existing combine-law tests (pure buffers, RangeError throws, byte-level expectations). No code excerpt needed; keep the file's existing describe/it naming and buffer fixtures. New tests needed: depth 0 → byte-identical relief; no Height map → unchanged; mask = source alpha × overlay opacity; positive-offset encoding `c = depth · H`; determinism (same inputs ⇒ identical bytes).

---

### `app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts` (test, codec round-trip)

**Analog:** itself (and `scriptTimelineCodec.test.ts`). Add: v10 round-trip preserving `reliefDepth`; v9 buffer decodes with the default depth; v10 header version; older-version rejection unchanged. The blendMode-v9 tests added by quick 261218-vgz are the exact template for a new photo field's codec tests.

---

### `app/src/components/physic-paint/view/physicsPaintPhotoReferenceController.ts` (controller hook, signals)

**Analog:** itself — full file in context.

**Ports interface (44–61) — add a depth port beside `setOpacity`/`setBlendMode`:**
```ts
export interface PhysicsPaintPhotoReferencePorts {
  getDocument: (layerId: string) => EfxPaintDocument | undefined;
  setOpacity: (layerId: string, opacity: number) => PhotoReferenceDisplayResult;
  setTransformLocked: (layerId: string, locked: boolean) => PhotoReferenceDisplayResult;
  setVisible: (layerId: string, visible: boolean) => PhotoReferenceDisplayResult;
  setTransform: (layerId: string, transform: PhotoReferenceTransform) => PhotoReferenceDisplayResult;
  setBlendMode: (layerId: string, blendMode: BlendMode) => PhotoReferenceDisplayResult;
  clearReference: (layerId: string) => PhotoReferenceMutationResult;
  resolveFilename: (sourceRef: string) => string | undefined;
}
```
**Committed-control pattern (D-03, 0–100% display like `opacityPercent`, 180–182):**
```ts
  const commitOpacity = (percent: number): void => { ... };
  // quick 261218-vgz UAT: live opacity — the slider writes the store on every
  // input so the ghost previews the change in real time.
  const commitOpacity = (percent: number) => {
    setOpacity(layerId, percent / 100);
  };
```
**Live-read + compare guard (235–240):**
```ts
  const commitBlendMode = (next: BlendMode) => {
    if (!BLEND_MODE_VALUES.includes(next)) return;
    const current = getDocument(layerId)?.photoReference?.blendMode;
    if (next === current) return;
    setBlendMode(layerId, next);
  };
```
**View-state signal pattern (161–176)** — for a draft signal if the depth draft lives in the controller rather than the document: `openAccordion = useSignal<Record<...>>(...)`, `scaleProportionalSignal = useSignal(true)`. **Store-version narrow read (131–134)** keeps the modal re-rendering on store writes: `efxPaintVersion.value;`. **Defaults (118–124):** `DEFAULT_OPACITY_PERCENT = 50`, `DEFAULT_TRANSFORM` identity, `BLEND_MODE_VALUES`. **`defaultPorts` (284–293)** returns safe no-op results with named reasons (`{ ok: false, reason: 'no-photo-reference' }`).
What to add: `reliefDepthPercent` in the returned interface (81–109), `hasHeightAsset` (from a port resolving the source ref → decal set Height asset), `commitReliefDepth(percent)` (0..100 → 0..1), and native-disabled when no Height asset (D-02). Signals-only rules: never `useState`, never write signals in the render body, invert toggles from a LIVE `getDocument` read (244–254).

---

### `app/src/components/physic-paint/view/PhysicsPaintPhotoReferenceDialog.tsx` (component, UI request-response)

**Analog:** itself — the Compositing accordion (479–549). The "Relief depth" row goes beside Blend mode / Opacity (D-01; CONTEXT §Integration Points).

**Accordion shell (479–493):** `data-open={openAccordion.value.compositing ? 'true' : 'false'}`; `<button ... aria-expanded={openAccordion.value.compositing} onClick={() => toggleAccordion('compositing')}>`; label `Compositing`. Signals read via `.value` in JSX — no hooks.

**Blend row (495–510) — label + native select + disabled/no-source:**
```tsx
<div class="physics-paint-photo-reference-blend-row">
  <span class="physics-paint-photo-reference-label">Blend mode</span>
  <select
    class="physics-paint-photo-reference-blend-select"
    aria-label="Blend mode"
    value={blendMode}
    disabled={!hasSource}
    onChange={(event) => commitBlendMode((event.currentTarget as HTMLSelectElement).value as BlendMode)}
  >
    <option value="normal">Normal</option>
    ...
  </select>
</div>
```

**Opacity custom slider (511–545) — the exact markup to copy for Relief depth (0–100, step 1):**
```tsx
<div class="physics-paint-photo-reference-opacity">
  <div class="physics-paint-photo-reference-opacity-labels">
    <span class="physics-paint-photo-reference-label">Opacity</span>
    <span class="physics-paint-photo-reference-label-spacer" aria-hidden="true" />
    <output>{opacityPercent}%</output>
  </div>
  <div class="physics-paint-photo-reference-slider">
    <div class="physics-paint-photo-reference-slider-rail" aria-hidden="true" />
    <div class="physics-paint-photo-reference-slider-fill" aria-hidden="true"
         style={{ width: `${opacityPercent}%` }} />
    <div class="physics-paint-photo-reference-slider-thumb" aria-hidden="true"
         style={{ left: `calc(${opacityPercent}% - 6px)` }} />
    <input
      id="physics-photo-reference-opacity"
      type="range" role="slider" aria-label="Opacity"
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={opacityPercent}
      min={0} max={100} step={1} value={opacityPercent}
      class="physics-paint-photo-reference-slider-input"
      onInput={(event) => commitOpacity(Number((event.currentTarget as HTMLInputElement).value))}
    />
  </div>
</div>
```
Disabled state: native `disabled` attribute + explanatory `title` (D-02: row disabled/absent when no Height asset; no standing warning line). Geometry rows elsewhere in the same dialog use `SliderStepper` (imported line 3) — acceptable only if the design wants it; the Opacity slider is the nearer sibling per D-01. `hasSource` is the existing disabled gate; add `hasHeightAsset` (or an OR with it) for the new row.

---

### `app/src/efx-paint/document/efxPaintDocument.ts` (model, document schema — conditional)

**Analog:** itself — IF the depth draft is carried on the track (Claude's Discretion; the alternative is a controller draft signal, in which case this file and the next two are untouched).

**`PhotoReferenceTrack` (179–188):**
```ts
export interface PhotoReferenceTrack {
  readonly id: string
  readonly sourceFrameRefs: readonly string[]
  readonly revision: number
  readonly visibleInStudio: boolean
  readonly opacity: number
  readonly transform: PhotoReferenceTransform
  readonly transformLocked: boolean
  readonly blendMode: BlendMode
}
```
**Optional-additive law precedent (263–271, `light?`):** absent means a default resolved by the reader; the factory never writes it so pre-milestone projects save byte-identically; the parser admits exactly the allowed members fail-closed. A `reliefDepth?: number` (0..1) on the track follows this law, or — cleaner for a display-preference draft — mirror `blendMode` (required, parser defaults legacy to `'normal'`, 462–463). Note the track field is a **draft before Paint**: the recorded `AquarellePhotoEvent` carries the authoritative per-placement depth (D-01).

---

### `app/src/efx-paint/document/efxPaintDocumentParsers.ts` (parser, fail-closed — conditional)

**Analog:** itself — exact-key-set allowlist and parser (if the track gains a field).

**Allowlist (115):**
```ts
const PHOTO_REFERENCE_KEYS = new Set(['id', 'sourceFrameRefs', 'revision', 'visibleInStudio', 'opacity', 'transform', 'transformLocked', 'blendMode']);
```
**Parser excerpt (438–477):**
```ts
  if (!isPlainRecord(value)) { throw new Error('PhotoReferenceTrack: expected a record.'); }
  if (!hasOnlyKeys(value, PHOTO_REFERENCE_KEYS)) {
    throw new Error('PhotoReferenceTrack: unknown members; expected exactly id, sourceFrameRefs, revision, visibleInStudio, opacity, transform, transformLocked, blendMode.');
  }
  ...
  // 261218-vgz: missing blendMode (legacy document JSON) defaults to 'normal'.
  const blendMode = value.blendMode === undefined ? 'normal' : value.blendMode;
  if (!isBlendMode(blendMode)) {
    throw new Error('PhotoReferenceTrack: blendMode must be one of normal, screen, multiply, overlay, add.');
  }
  return Object.freeze({ id: value.id, ..., opacity: value.opacity, transform: parsePhotoReferenceTransform(value.transform), transformLocked: value.transformLocked, blendMode });
```
Adding a field means: add to `PHOTO_REFERENCE_KEYS`, update the unknown-members message, validate + default, include in the frozen return. LightSettings clamp bands also live in this parser (unchanged, D-21).

---

### `app/src/stores/efxPaintStore.ts` (store, mutation setter — conditional)

**Analog:** `setDocumentLight` (1102–1136) — the one-writer mutation pattern if a `setPhotoReferenceReliefDepth` setter is added (replacing the controller-draft option).
```ts
export function setDocumentLight(
  layerId: string,
  patch: Partial<PaintDocumentLight>,
): BackgroundFallbackMutationResult {
  const document = getDocument(layerId);
  if (!document) return { ok: false, reason: 'clip-not-found' };
  ...
  const candidate: EfxPaintDocument = { ...document, light };
  if (buildEfxPaintDocumentRevision(candidate) === buildEfxPaintDocumentRevision(document)) {
    return { ok: true, descriptor: null };
  }
  const next: EfxPaintDocument = { ...candidate, documentRevision: document.documentRevision + 1 };
  _documents.set(layerId, next);
  _notifyChange();
  return { ok: true, descriptor: { operationId: crypto.randomUUID(), operationKind: 'set-document-light', before: document, after: next } };
}
```
Pattern: read document → immutable spread → canonical-revision idempotence compare → single revision bump → notify → descriptor. Note display preferences like opacity/blendMode do NOT bump `documentRevision` (they live on the track as display fields via their own store ops) — mirror the existing `setPhotoReferenceBlendMode`/`setPhotoReferenceOpacity` store ops rather than `setDocumentLight` if depth is a display draft (look them up beside the ports at `efxPaintStore` before implementing).

---

### `app/src/components/physic-paint/PhysicsPaintStudio.tsx` (component handler, request-response)

**Analog:** itself — the Reference Paint handler records the photo event (11330–11344):
```ts
      const photoEvent = recordAquarellePhotoPlacement({
        playFrame: frame,
        keyId,
        sourceRef: verdict.ref,
        transform: {
          x: referenceTrack.transform.x,
          y: referenceTrack.transform.y,
          scaleX: referenceTrack.transform.scaleX,
          scaleY: referenceTrack.transform.scaleY,
          rotation: referenceTrack.transform.rotation,
        },
        opacity: referenceTrack.opacity,
        blendMode: referenceTrack.blendMode,
        projectWidth: projectCanvasWidth,
      });
      aquarelleResetSheetRef.current?.();
      const ok = await rotoScript.applyAquarelleTimeline(getAquarelleEventsForFrame(frame));
      if (!ok) {
        removeAquarellePhotoPlacement(photoEvent.photoId);
        ...
      }
```
Context above the call: `verdict = physicPaintStore.getReferenceSourceFrameVerdict(layerId, frame)` (11262), `ensureAquarelleDurableBaseRef.current(frame)` (11317), guard checks `stillValid()` / `rotoScript.applying.peek() || rotoScript.mutationLocked.peek()` (11309–11329). Add `reliefDepth` (from the draft signal or track) to the recorded input — this is the single place a placement's depth is captured (D-01). Default 100% only when the resolved source is a decal set with a Height asset (D-02); plain image sources record 0 / no relief. The handler also needs the Height-asset presence lookup for the default (imageStore pattern below).

---

### `app/src/stores/imageStore.ts` (store, asset lookup)

**Analog:** itself — the decal set → library ref projection (48–59) is what links a placement's `sourceRef` to its Height asset.
```ts
const decalSets = signal<MceDecalSet[]>([]);          // line 42

function decalSetToLibraryRef(set: MceDecalSet): MceLibraryImageRef {
  const diffusePath = set.maps.diffuse.path;
  return {
    id: set.id,                                        // <-- placement.sourceRef === set.id
    original_filename: diffusePath.replace(/\\/g, '/').split('/').pop() ?? diffusePath,
    source_path: diffusePath,
    thumbnail_path: set.thumbnail_path,
    width: set.width,
    height: set.height,
    format: 'webp',
  };
}
```
`toMceDecalSets` (214–230) copies all six maps including `height: {...set.maps.height}`. `MceDecalSet`/`MceDecalMaps` are in `app/src/types/project.ts:302–321` (`maps.height` is `MceLibraryImageRef`-shaped with an absolute `path`); `app/src/lib/mceDecalSets.ts` is the fail-closed manifest reader. **Height asset path resolution:** `placement.sourceRef` → find set in `decalSets.value` by `set.id` (the library ref id) → `set.maps.height.path` is the Height asset's absolute path (D-11; already produced by Phase 65 — no re-conversion). If the set has no height map (or `maps.height.path` missing), the placement has no relief (D-02/D-26). Where the path→bytes decode helper lives is a planner decision; `physicPaintStore`'s decode cache below is the reuse candidate.

---

### `app/src/stores/physicPaintStore.ts` (store, pure map lookup)

**Analog:** itself — decode-once lookup pattern (4213–4229):
```ts
  getReferenceSourceBytes(sourceRef: string): Uint8Array | null {
    return _referenceSourceImages.get(sourceRef) ?? null;
  },
  getDecodedImage(bytes: Uint8Array): ImageBitmap | null {
    return _compositorDecode(bytes);
  },
  whenDecodedImage(bytes: Uint8Array): Promise<ImageBitmap | null> { ... }  // 4236
  getDecodedImageStatus(bytes: Uint8Array): DecodedImageStatus { ... }        // 4252
```
`getDecodedImage` reuses the `_compositorDecode` token cache (keyed by bytes token) — the no-decode-storm rule. A Height-asset bytes lookup (if added here) should follow these pure-lookup + cached-decode shapes; the compositor dep `resolveHeight` would then mirror the `resolveImage` closure wired in `physicsPaintRotoPlayScriptController.ts` (2722–2725). `resolveReferenceSourceAssetUrls` (1012–1026) and `hydrateReferenceSourceImagesFromLibrary` (1038–1047) show how reference source bytes enter `_referenceSourceImages`; `_resolveReferenceSourceImage` is at 2369.

---

## Verified no-edit anchors (flag chain & existing wiring stay)

| File | Line | Why unchanged |
|------|------|---------------|
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | 729 | `smoothRelief` present-must-be-true guard stays — bit repurposed (semantics only) |
| `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts` | 218 | `smoothRelief` duplicate projection stays |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | 462, 809, 885 | `engine.setLight(light)` live path + `smoothRelief` spill stay; light already wired live |
| `app/src/components/physic-paint/view/RightPanelLightTab.tsx` | — | Light panel controls unchanged (D-21) |
| `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptRenderer.ts` | — | already forwards `light`/paper to the engine |
| `app/src/types/project.ts` | 302–321 | `MceDecalMaps.height` / `MceDecalSet` already carry the Height path |
| `app/src/lib/mceDecalSets.ts` | — | fail-closed decal-set manifest reader (already shipped Phase 65) |
| `app/src-tauri/src/services/decal_conversion.rs` | 61, 64, 1009, 1068 | Height asset already produced: `HEIGHT_MIX_WEIGHT = 0.5`, `DISPLACEMENT_TRUE_GAIN = 7.0359`, `signed_to_height_byte = round((0.5 + 0.5·signed)·255)`, `build_height_rgba` (D-11 — no re-conversion) |
| `packages/efx-watercolor/src/payload/codec.ts` | 139–142 | JSON payload codec photo arm delegates to `photoEvent.ts`; smoothRelief guard unchanged |

---

## Shared Patterns

### 1. Exact neutral identities (D-22) — non-negotiable source shape
**Source:** `packages/efx-watercolor/src/playground/shaders.ts` emboss block 3549–3589; Engine light uniforms 6465–6479.
**Apply to:** every new shading/deposit/erosion term.
- Flat field: `n = (0,0,1)` ⇒ `dot(n, L) - L.z` = 0 exactly, and `pow(dot(n,uSpecHalf), g) - pow(uSpecHalf.z, g)` = 0 exactly (both are post-subtractions, never precomputed — comment 3576–3580 explains why `pow(H.z,g)` cannot be CPU-precomputed: one-ulp GPU/CPU mismatch breaks the zero).
- `uFlat = 1` gates the whole sum via `(1.0 - uFlat)`; `uLightIntensity = 0` multiplies; `uReliefBump = 0` multiplies; `c <= 0.0` never enters the block; `shade == 1.0` emits the byte-identical legacy line (`vec3 litLinear = shade == 1.0 ? rgb : fromSRGB(lit);` line 3866).
- Depth 0 / no Height map / no decal must leave the relief field byte-identical (D-26).

### 2. Source-scan test law
**Source:** `packages/efx-watercolor/src/playground/emboss.test.ts` lines 42–106; `relief.test.ts` lines 644–759.
**Apply to:** every shader/engine pin update.
- vitest has no WebGL2 — pins are literal source scans (`sliceBetween`, `shaderSource`, `uniformNames`, `samplerNames`, `expectContains`, `expectNotContains`, `expectMatches`); failure messages name the missing literal, never dump the source.
- Byte-level neutral proof lives in `packages/efx-watercolor/probe/medium-engine` against `baselines/neutral-identity.json`.
- New programs register OUTSIDE the pinned twenty-three-program literal (`relief.test.ts:644–650`); tests assert `literal` does not contain the name and the literal's closing entry stays (`coverMask: this.g.program(S.coverMaskFS),`).
- Exact-string scratch/null pin also lives in `underlayPickup.test.ts:294`.

### 3. AQTL version law
**Source:** `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` lines 124–139, 163–175, 1427–1428.
**Apply to:** the photo event's new `reliefDepth` field.
- Encoder always writes the newest version (`SCRIPT_TIMELINE_BINARY_VERSION` → 10); decoder reads `Set([3..10])` via version-aware branches (`version >= 9 ? reader.u8() : 'normal'` becomes also `version >= 10 ? reader.f64() : <default>`); next save re-encodes as v10. Versions 1–2 stay refused (`unsupported-version`).
- An absent field on an older version decodes to a concrete default (blendMode → `'normal'` precedent).
- `smoothRelief` is a bit-only flag (`1 << 7`) — no payload byte, unchanged.

### 4. Signals-only modal/controller law
**Source:** `physicsPaintPhotoReferenceController.ts` (full file) + `PhysicsPaintPhotoReferenceDialog.tsx` 1–44; skill `efx-preact-reactivity`.
**Apply to:** the Relief depth row + controller draft.
- No `useState`; view state in `useSignal`; no render-body signal writes; narrow read of `efxPaintVersion.value;` (controller line 134) so a store write re-renders even under a memo-blocked parent.
- Controller reads ACCEPTED canonical state only; toggles invert from a LIVE `getDocument(layerId)` read at click time (244–254).
- Native `disabled` + explanatory `title`; no standing warning lines; `disabled={!hasSource}` gate on dialog controls.

### 5. Bake compositor / seam contract
**Source:** `physicsPaintPhotoPlacementBake.ts` 367–434; `aquarelleBake.ts` 206–213, 361–373; `engineAdapter.ts` 821–832.
**Apply to:** the decal relief deposit seam.
- Seam option mirrors `compositePhotoPlacements` (timeline order, frameIndex, width, height, optional companion raster); a throw fails the produce turn; the implementation catches and degrades to the input frame.
- Companion rasters are captured in the same adapter slot as the frame (`captureFrameWithCoverage`), optional adapter method with try/catch → null.
- Live = committed = re-render: the deposit goes into the engine's relief target BEFORE `exportCanvas('transparent')` so capture applies `input.light` + paper; the three bake capture sites are 1081, 1100, 1302.

### 6. One shared placement transform mapping
**Source:** `app/src/components/physic-paint/view/PhysicsPaintReferenceTransform.ts` lines 40–55; used by `physicsPaintPhotoPlacementBake.ts` 266–275.
**Apply to:** decal relief sampling (D-13 of Phase 66 carry).
```ts
export function resolveReferenceDrawPlacement(
  transform: PhotoReferenceTransform, sourceWidth: number, sourceHeight: number,
  zoom: number, targetWidth: number, targetHeight: number,
): ReferenceDrawPlacement {
  return {
    centerX: targetWidth / 2 + transform.x * zoom,
    centerY: targetHeight / 2 + transform.y * zoom,
    drawWidth: sourceWidth * zoom * transform.scaleX,
    drawHeight: sourceHeight * zoom * transform.scaleY,
    rotationDegrees: transform.rotation,
  };
}
```
Stamp pipeline: `resolveReferenceDrawPlacement` → `renderReferenceStampPixels` (`physicsPaintReferenceStamp.ts`) → `composeStampPixels` (straight alpha, `sa = sourceAlpha/255 × opacity`, `sa === 0` leaves destination untouched).

### 7. Fail-closed document parser allowlist
**Source:** `efxPaintDocumentParsers.ts` 115, 438–477.
**Apply to:** any new `PhotoReferenceTrack` field (if the draft lives on the track).

### 8. Height asset path resolution (Phase 65 carry)
**Source:** `imageStore.ts` 42, 48–59, 214–230; `types/project.ts` 302–321; `lib/mceDecalSets.ts`.
**Apply to:** deciding `hasHeightAsset` in the modal and resolving the relief source at bake.
- `placement.sourceRef` === `MceDecalSet.id` (via `decalSetToLibraryRef`'s `id: set.id`).
- The Height asset is `set.maps.height.path` (absolute disk path; disk-reference law — never copied into `.mce`).
- Missing set / missing height path ⇒ no relief (D-02/D-26 fail-closed).
- Decoded images reuse the decode-once cache (`_compositorDecode` via `physicPaintStore.getDecodedImage` / `whenDecodedImage`); never decode per draw.

### 9. Commands and guards (project rules)
- Tests: `pnpm --filter efx-motion-editor exec vitest run` — never watch. pnpm only (not npm); app lives under `app/`.
- Do NOT start the dev server (user runs it).
- Chunk budget 2 MB (no budget raise).
- Preact + `@preact/signals` only; consult `efx-preact-reactivity` before touching the modal row.
- No emojis; GSD artifacts in English.
- Phase skills to load before touching the matching surface: `.claude/skills/efx-studio-paint/SKILL.md` (router, load first), `efx-paint-emboss-light`, `efx-paint-photo-placement` (+ `references/photo-placement.md`), `efx-paint-parity-cache`, `efx-paint-solid-bristle` (+ `references/surface-law.md`), `efx-preact-reactivity`.

---

## No Analog Found

Laws/files with no direct prior implementation (the planner should derive these from the CONTEXT decisions D-04..D-08, D-16..D-18, D-20 and the partial anchors named):

| File / law | Role | Data Flow | Reason / partial anchors |
|------------|------|-----------|--------------------------|
| Decal relief deposit (new shader + engine/bake path; D-04, D-05, D-07, D-08, D-09) | shader / service | transform (batch GPU) | First decoded-image Height→relief-field deposit. Compose from `reliefFS` footprint law (101–133), the photo stamp placement/compositor (`physicsPaintPhotoPlacementBake.ts` 259–278, 367–434), and the relief target blend (`drawRelief`/`reliefErode`, Engine 4716–4775). No one-file analog. |
| Shared thickness-gated paper-tooth term (D-06, PROJ-15) | shader utility | transform | No brush-side thickness-gated tooth term exists yet; `reliefFS`'s `mix(1, smoothstep(thr±0.08, h), uGrain)` (line 131) gates WHETHER a dab deposits — a different law that stays. Gate input = accumulated composite above paper (coverage/transmittance). Gate curve is Claude's Discretion. |
| Additive neutral emboss crest glint (D-16) | shader | render | Only the surface-only Solid Bristle glint exists (`${glint}` lines 3646–3658, gated `solidW * uSolidGain * ... * covT`); the neutral path has no additive term today (comment 3581–3583: "a true additive white glint is out of scope" — now in scope). Mirror the route: `(1.0 - uFlat)` gate, `uLightIntensity`, `uSpecHalf`, flat-paper subtraction, additive `col +=`. |
| Wider-stride smoothed relief normal (D-18) | shader | render | Every existing emboss tap is 1 texel (`vec2(uTexel.x, 0.0)` etc., 3559–3560; `paperLightFS` same). The stride 2–3 constant and the normal formula itself are new; flat-field zero must hold. |
| `reliefDepth` field in `AquarellePhotoEvent` / AQTL v10 (D-01) | model/codec | serialization | No prior field on the photo event beyond opacity/blendMode — copy the blendMode-v9 addition pattern (photoEvent.ts 45–218, scriptTimelineCodec.ts 981–1031 / 1413–1457). Partial analog only. |
| Height-asset bytes load + decode path for the relief compositor | store utility | file-I/O | `getReferenceSourceBytes` reads `_referenceSourceImages` keyed by reference sourceRef; the Height asset is a decal-set map path (`set.maps.height.path`), so the path→bytes+decode lookup is new (reuse `getDecodedImage`/`_compositorDecode`). Partial analog only. |

---

## Metadata

**Analog search scope:** `packages/efx-watercolor/src/{playground,payload,bake,adapter}`, `packages/efx-paint-host/src/{script,animation}`, `app/src/components/physic-paint/{view,roto,performance,engine}`, `app/src/efx-paint/document`, `app/src/stores`, `app/src/types`, `app/src/lib`, `app/src-tauri/src/services/decal_conversion.rs`, `.claude/skills/efx-*`.
**Files scanned:** ~40 candidate source files (all analog paths verified git-tracked via `git ls-files`; zero gitignored mirrors named).
**Pattern extraction date:** 2026-12-19
**Phase:** 67 — Relief, Grain & Light Response
