# Quick Task 261217-h8y: Pickup over the committed key cache — Research

**Researched:** 2026-12-17
**Domain:** efx-watercolor WebGL2 engine — bristle pickup / gather-smear read of the committed underlay (KEY = CACHE)
**Confidence:** HIGH on all read sites, gates, texture units, lifecycle and test pins (every file opened this session). The exact sheet/base wet-merge formula and the `bristleCanvasFS` wiring are Claude's Discretion and are proposed, not locked.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

#### Base wetness
- A committed-base texel reads ALWAYS WET: its wetness is its normalized cover weight only, with the age term treated as 0 (no drying window, no hold-wet gating). Pickup over the cached image works any time on the key — minutes after opening it, not just at bind time.

#### Coefficient conversion
- The sRGB underlay is converted once, on the GPU, at `setUnderlay` time: one full-screen pass renders the decoded underlay into two 7-absorbance-coefficient textures (same coefficient layout as the sheet's inkA/inkB pair). Both the carrier and the gather snapshot read those coefficient textures — no per-tap conversion in the pickup shaders.

#### Base lift weight
- A base texel's weight in the `liftGate` cover channel is the display's own darkness alpha `1 − min(t)` (the same alpha law as `rasterAlpha.ts` / displayFS mode 4). A pale image lifts softly, a dense image lifts at full strength; white texels are zero pigment.

### Claude's Discretion
- Exact coefficient-texture formats/units (must match the ink/fixed coefficient semantics), the conversion pass's placement in the engine (program, texture lifecycle, disposal with `underlayTex`), how the base sample is merged with the sheet sample in the three-tap weighting, and the `bristleCanvasFS`/smear wiring details.
- Whether/how the conversion pass and its textures are refreshed when the underlay URL changes (the existing `setUnderlay` re-upload path).

### Deferred Ideas (OUT OF SCOPE)
None recorded in CONTEXT.md. CONTEXT's Guardrails still bind (restated below under "Hard guardrails").
</user_constraints>

## Summary

Pickup reads only the live sheet: `bristleCarrierFS` takes its three colour taps from `uInkA/uFixedA/uInkB/uFixedB`, weights them by `uCover` (`shaders.ts:908-925`), gates on `lowestCover`-style `liftGate` (`:925`) and `wetAt` (`:876-882`), and mixes on `pickup` (`:957`). The gather's smear reads the same sheet through the `bristleCanvasFS` snapshot (`:797-805`) and its own `wetAt` (`:1637-1647`). The committed base image is bound only as `uUnderlay` inside `drawDisplay` (`Engine.ts:6291-6296`, `shaders.ts:3801-3811`) — the pickup shaders never sample it. The design is to feed the pickup path the committed base through the already-bound underlay, converted ONCE on the GPU into a coefficient pair at `setUnderlay` time, and to mirror the display's own combination law `t' = t_sheet × t_base^(1 − cover)` in coefficient space: `c_eff = c_sheet + c_base·(1 − cover)`, union cover weight `cov_eff = cov_sheet + baseAlpha·(1 − cover)`.

**Primary recommendation:** add one full-screen conversion program `baseCanvasFS` (emitted from `spectralData` exactly like `displayBasisGLSL`), two document-sized RGBA16F targets owned beside `underlayTex` (NOT in `docTargets()`), re-rendered on every `setUnderlay(source)` and on any doc re-allocation; then add BASE PERMUTATIONS of the carrier / snapshot / gather — compiled lazily only when `this.underlayTex !== null`, leaving the neutral programs byte-identical — that add `uBaseA/uBaseB` (units 11/12 carrier, 5/6/… snapshot, 12/13 gather) with the laws below. Gate the whole read on `underlayTex !== null` so `syncUnderlay`'s existing seeded/cache-eye gate is inherited untouched and exports (which never bind an underlay) stay stroke-only by construction.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|---|---|---|---|
| Committed-base → 7-absorbance conversion | Engine GPU (full-screen pass, `Engine.setUnderlay`) | — | Locked: converted once on GPU at `setUnderlay`; the sheet's coefficient layout is GPU-side |
| Pickup canvas read (carrier + gather smear) | Engine fragment shaders (bristle carrier / gather permutations) | — | Pickup is computed in the carrier fragment and the gather's `wetAt`/smear; preview = pickup requires one shared canvas source |
| Underlay binding / unbinding (blank-sheet-only gate) | App (`AquarelleCanvasLayer.syncUnderlay`) | Engine (`underlayTex !== null`) | Existing `appliedUnderlayUrl` / `aquarelleSheetSeeded` / cache-eye gate already decides what is bound; engine mirrors it by presence |
| Export / capture / bake parity | Engine export paths + bake (`aquarelleBake`) | — | Exports never bind the underlay (`underlayLive` requires `target === null`); bake engines never call `setUnderlay` |

## Standard Stack

No new packages. In-repo modules touched (all existing):

| Module | Role in this task |
|---|---|
| `packages/efx-watercolor/src/playground/shaders.ts` | Pickup read sites (`bristleCarrierFS:819-980`, `bristleCanvasFS:797-805`, `BRISTLE_GATHER` at `1069-2060` / consumers `2116-2297`, `2730-2772`); new conversion FS + base permutations |
| `packages/efx-watercolor/src/playground/spectral.ts` / `spectralData.ts` | Coefficient tables and the exact sRGB→coefficient math to mirror on the GPU (`pigmentFromHex:59-68`, `displayBasisGLSL:189-207` is the existing table-emission pattern) |
| `packages/efx-watercolor/src/playground/Engine.ts` | `setUnderlay:2258-2279`, `underlayTex:825`, target allocation / disposal, `carrierPass:5065-5160`, `bindGather:5307-5465`, `bristleSnapshot:5631-5642`, program selection |
| `packages/efx-watercolor/src/playground/gl.ts` | `target():84-118`, `draw():147-159`, `disposeTarget/disposeTargets:291-301`, `bindTex:176-181` |
| `packages/efx-watercolor/probe/pickup-collapse/probe.ts` | CPU mirror (`underlayCoeffsCpu:296-317`, `wetAtUV:387-414`, `baseAlphaAt:377-380`) — must follow the new law or it stops being evidence |
| App layer `AquarelleCanvasLayer.tsx` | **No change expected** — `syncUnderlay:1039-1069` already binds/unbinds; `resetSheet:1330-1337` already sets `aquarelleSheetSeeded.value = false` |

## Key Findings

### F1 — Pickup read sites and their texture-unit budget (all `[VERIFIED]` this session)

**Carrier** `bristleCarrierFS` (`shaders.ts:819`):
- `canvasAt(uv)` = `texture(uInkA, uv) + texture(uFixedA, uv)`; `canvasAtB(uv)` = `(texture(uInkB, uv) + texture(uFixedB, uv)).rgb` (`:852-858`).
- Three taps at `pos ± tapUv` (`:908-910`): `a0/a1/a2 = texture(uCover, pos±tapUv).x`; weights `w0=w1=w2=a_i`; `wSum` (`:911-914`); `canvasA/canvasB = Σ canvasAt(tap)·w_i / wSum`; `canvasAlpha = wSum * (1.0/3.0)` (`:920-924`); `liftGate = smoothstep(0.55, 0.85, clamp(canvasAlpha / uBodyFloor, 0.0, 1.0))` (`:925`).
- Same-paint gate `samePaint = cross7 / sqrt(max(own2 * can2, 1e-8))` (`:938`), `liftGate *= 1.0 - smoothstep(0.975, 0.995, samePaint)` (`:945`).
- `wet = (wetAt(pos - tapUv) + wetAt(pos) + wetAt(pos + tapUv)) * (1.0 / 3.0)` (`:946`).
- `wetAt(uv)`: `if (uWetMode == 1) { float age = max(uNow - texture(uTimes, uv).r, 0.0); return exp(-age / max(uWetSeconds, 1.0)) * clamp(texture(uCover, uv).x / uBodyFloor, 0.0, 1.0); }` (mode 0 is the recorded A/B proxy) (`:876-882`).
- `pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75)` (`:957`); `carriedA = mix(paintA, canvasA, pickup)` / `carriedB = mix(paintB.rgb, canvasB, pickup)` (`:960-962`).

**Gather** (`bristleGatherSource`, `shaders.ts:1069-2060`; `BRISTLE_GATHER = bristleGatherSource(true)` `:2063`):
- Its own `wetAt(uv)`: `float age = max(uNow - texture(uTimes, uv).r, 0.0); … return exp(-age / max(uWetSeconds, 1.0)) * min(texture(uSnapB, uv).a / uBodyFloor, 1.0);` (`:1637-1647`).
- `smearWeight(nearest, alongPx, wet)` = `clamp(uSmear*wet*hash21(...), 0, uSmearCap)` (`:1675-1681`).
- Consumers (all three read `uSnapA/uSnapB` and call `wetAt(vUv)` inside `if (uSmear > 0.0)`):
  - `bristleDepositFS` (`:2116-2249`): `smear = smearWeight(g.nearest, uAlongPx + q.y * uHalfWidthPx, wetAt(vUv))` (`:2142`); **solid gate** `smear *= smoothstep(0.55, 0.85, clamp(snapB.a / uBodyFloor, 0.0, 1.0))` (`:2148`); `samePaint` on `snapA/snapB.xyz` (`:2223-2227`); `cA = mix(cA, snapA, smear)` / `cB = mix(cB, snapB.xyz, smear)` (`:2228-2229`).
  - `bristleCoverFS` (`:2267-2297`): same `wetAt`/`smearWeight`/`samePaint` (`:2283-2294`), `target = mix(target, a * uCoverTarget * snapB.a, smear)` — **`snapB.a` is read as the cover target** (`:2294`).
  - `bristleCoverLayerFS` (`:2730-2772`): `if (uSmear > 0.0 && uSmearSmooth < 0.5)` smear block (`:2754-2764`).
- The gather source is the ONE law included by every consumer; a new variant must come out of `bristleGatherSource` as another flag (the existing `extended/surface/corner/offset` pattern), not a second copy (`:984-990`, `:1016-1017`).

**Sheet snapshot** `bristleCanvasFS` (`:797-805`): `oA = texture(uInkA, vUv) + texture(uFixedA, vUv);` `vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb;` `oB = vec4(b, texture(uCover, vUv).x);`. Drawn over the dab rect by `Engine.bristleSnapshot` (`Engine.ts:5631-5642`), gated `if (this.params.pickup > 0)` before the deposit (`Engine.ts:5555`).

**Texture-unit occupancy** (`Engine.ts`, `bindTex(unit, …)`):
- `carrierPass:5065-5160`: units 0–9 (`uPaintA/B, uState, uShape, uInkA/B, uFixedA/B, uWet, uCover`), unit 10 = `uTimes` (`:5150`)? **free: 11–15**.
- `bindGather:5307-5465`: 0–3 reservoirs, 4 `uTip`, 5 `uSnapA`, 6 `uSnapB`, 7 `uTimes`, 8/9 `uPrevA/B`, 10 `uPrevCover`, 11 `uPaper` (`:5435-5453`) → **free: 12–15**.
- `bristleSnapshot:5631-5642`: 0–4 (`uInkA, uInkB, uFixedA, uFixedB, uCover`) → **free: 5–15**.
- WebGL2 guarantees ≥ 16 texture image units per stage `[ASSUMED — WebGL2 spec; 4 free units per program is enough for 2 base textures]`.

### F2 — Combination law to implement

Mirror the display's own law (CONTEXT Direction; `displayFS` mode 4 `shaders.ts:3801-3811`):

```glsl
if (uUnderlayOn > 0.5){
  vec3 tNew = fromSRGB(lit);
  vec3 tBase = fromSRGB(texture(uUnderlay, uv).rgb);
  float cov = clamp(texture(uCover, uv).x, 0.0, 1.0);   // sheet arm
  vec3 all = min(toSRGB(tNew * pow(tBase, vec3(1.0 - cov))), vec3(1.0));
  …
}
```

`[VERIFIED: shaders.ts:3801-3811]` — absorbance add, base attenuated by `t_base^(1 − cover)`.

Per texel, with `cs = clamp(texture(uCover, uv).x, 0.0, 1.0)`, `ba = baseAlpha` (the darkness alpha `clamp(1 − min(t.r,g,b), 0, 1)` of the sRGB underlay texel — Locked "Base lift weight"), `share = 1 − cs`:

- **Effective coefficients:** `c_eff = c_sheet + c_base · share` (Locked/Direction — "Where the sheet has paint, the sheet wins; where it has none, the base image is the canvas").
- **Effective cover weight (the liftGate channel and tap weight):** `w_eff = cs + ba · share`. This is the same union form the display uses for the layer arm (`shaders.ts:3403-3405`: `'clamp(1.0 - (1.0 - texture(uCover, uv).x) * (1.0 - layerAeff), 0.0, 1.0)'`): `1 − (1−cs)(1−ba) = cs + ba − cs·ba = cs + ba·(1−cs)`. White texels have `ba = 0` → zero pigment; a full-core dab (`cs = 1`) replaces the base (`share = 0`).
- **Three-tap weighting (carrier `:908-924`):** replace each `a_i = texture(uCover, tap_i).x` with `w_i = cs_i + ba_i·(1 − cs_i)`; `canvasAlpha = wSum/3` (unchanged); `canvasA/canvasB` average of `c_eff(tap_i)` weighted by `w_i`. `liftGate` (`:925`) and the `samePaint` cosine (`:935-945`) need no expression change — `samePaint` now naturally compares the brush pigment to `canvasA/canvasB` that include base coefficients (CONTEXT "samePaint … base coefficients join canvasA/canvasB").
- **Wetness (Locked "Base wetness"):** base contribution is `min(ba · share / uBodyFloor, 1.0)` with the age term 0 (always wet); sheet contribution keeps the existing `exp(-age / max(uWetSeconds, 1.0)) · min(cs / uBodyFloor, 1.0)`. A candidate exact merge that reduces to today's expression when `ba = 0`:
  `wet = clamp(exp(-age / max(uWetSeconds, 1.0)) * clamp(cs / uBodyFloor, 0.0, 1.0) + min(ba * share / uBodyFloor, 1.0), 0.0, 1.0)`.
  This is discretion (exact merge is not locked); it satisfies "wetness is its normalized cover weight only, age term 0" for a bare base texel (`cs = 0` → `wet = min(ba/uBodyFloor, 1)`).
- **Note the floor normalisation:** both `wetAt`s divide by `uBodyFloor` (= `BRISTLE_BODY_ALPHA_FLOOR` 0.5, bound at `Engine.ts:5156` `gl.uniform1f(p.u.uBodyFloor!, BRISTLE_BODY_ALPHA_FLOOR);`) and the lift/solid gate smoothsteps use `uBodyFloor`. A base's `ba` (sRGB darkness alpha, 0..1) runs through the same normalisation; an image at `ba ≥ 0.5` reads fully covered (the same body ceiling the sheet uses).

**Snapshot / gather wiring (Claude's Discretion — recommended shape):**
- Keep `oB.a` in the base snapshot as the **sheet cover** (not the union), so the gather can use `cs = snapB.a` and `union = cs + ba·(1 − cs)` for (a) the solid gate at `bristleDepositFS:2148` and (b) its `wetAt`; `oA`/`oB.rgb` become `ink + fixed + c_base·share`, so `samePaint` and the smear mix read the same effective canvas the carrier averages.
- Give the base gather permutation its own `wetAt` (e.g. `wetAtBase`) using the same merge formula; it may read `uBaseB.a` directly for `ba`.
- Alternatively write the union cover into `oB.a` and bind a separate sheet-cover texture to the gather — more bindings, less clear; the sheet-cover-in-`oB.a` shape is cleaner and leaves `bristleCoverFS:2294`'s `snapB.a` cover-target read semantically the sheet's.

### F3 — GPU conversion pass (Locked: once, at `setUnderlay` time)

**Math to mirror exactly** (`spectral.ts:46-68`, read verbatim this session):
- uncompand (sRGB→linear), `spectral.ts:17`: `const uncompand = (x: number) => (x < 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4));`
- `reflectance(srgb)` (`:46-56`): subtract `w = min(r,g,b)`; `c = min(g,b)`, `m = min(r,b)`, `y = min(r,g)`; `rr/gg/bb = min(max(0, r−b), max(0, r−g))` etc.; `PRIMARIES.map(k => Math.max(SPECTRAL_EPSILON, w + c*k[0] + m*k[1] + y*k[2] + rr*k[3] + gg*k[4] + bb*k[5]))`.
- `pigmentFromHex` (`:59-68`): `absorbance = reflectance(...).map(v => -Math.log(v))`; `coeffs[k] = Σ_i BASIS[k][i] * absorbance[i]` (7 coefficients).
- Data root: `spectralData.ts:11` `SPECTRAL_EPSILON = 1e-4`, `:14` `PRIMARIES` (38×6), `:17` `BASIS` (7×38), `:20` `DISPLAY_BANDS`, `:23` `DISPLAY_RGB_WEIGHTS`.

The probe already carries the exact CPU twin of this conversion (`probe/pickup-collapse/probe.ts:296-317` `underlayCoeffsCpu`) — reuse it as the GLSL conversion's validation oracle (byte-close coefficient compare) and as the mirror to keep in sync.

**Existing pattern for emitting tables to GLSL:** `displayBasisGLSL()` (`spectral.ts:189-207`) emits `const` arrays and band statements from `spectralData`; add e.g. `pigmentFromDisplayGLSL()` that emits `PRI_A[38]` (`vec4`), `PRI_B[38]` (`vec2`), `BASIS_K[266]` (or arrays indexed `k*38+i`) and a `main` computing `t = texture(uUnderlay, vUv).rgb` → coefficients. Keep one source of truth: emit from the imported tables, never retype literals.

**Pass shape:**
- New fragment program `baseCanvasFS` (or similar) with a full-screen quad (`gl.draw` to a target, `gl.ts:147-159`), input `uUnderlay` (the RGBA8 texture uploaded with `UNPACK_FLIP_Y_WEBGL` in `setUnderlay:2270-2272`), outputs: attachment 0 `vec4(c0..c3)`, attachment 1 `vec4(c4,c5,c6, baseAlpha)` — the canonical coefficient layout the carrier documents at `shaders.ts:847-851` ("attachment A carries c0..c3 (its .a is a real coefficient, not spare) and attachment B.rgb carries c4..c6"). Packing `baseAlpha` into `baseB.a` matches the snapshot's `oB.a` pattern.
- Target format: two `HALF_FLOAT_RGBA` attachments at `dw × dh` (same as `ink`/`fixed`, `Engine.ts:1224-1225`), LINEAR + CLAMP_TO_EDGE (`g.target(this.dw, this.dh, [HALF_FLOAT_RGBA, HALF_FLOAT_RGBA], gl.LINEAR)`). Note: half-float coefficient precision is what the sheet itself uses (ink/fixed are HALF_FLOAT_RGBA), so the base read is in the same space by construction.
- Base alpha needs the sRGB texel directly — compute `ba = clamp(1.0 - min(t.r, min(t.g, t.b)), 0.0, 1.0)` in the same pass from the raw sample (Locked "Base lift weight": `1 − min(t)`; parity with `rasterAlpha.ts`'s `alpha = 255 − min(r,g,b)` and displayFS mode 4's `alpha = clamp(1.0 − tMin, 0.0, 1.0)` at `shaders.ts:3812`).

### F4 — Gate and lifecycle `[VERIFIED]`

- **Gate:** `this.underlayTex !== null` (`Engine.ts:825` field, set/cleared only in `setUnderlay:2258-2279`). Display's own gate: `const underlayLive = target === null && mode === MODE.pigment && this.underlayTex !== null;` (`Engine.ts:6294`). Pickup only reads canvas, so gating the base read on `this.underlayTex !== null` mirrors the app's gate exactly: `syncUnderlay` (`AquarelleCanvasLayer.tsx:1039-1069`) binds `url = seeded ? null : underlayUrlRef.current` and `visible = seeded ? false : frozenCacheVisible.value` (`:1044-1046`), early-returns when unchanged (`:1047`), and calls `engine.setUnderlay(null)` / `engine.setUnderlay(opaque ? image : null)` (`:1053, :1061, :1066`). The engine must not add a second gate of its own.
- **Seeded / cache-eye:** `resetSheet` sets `aquarelleSheetSeeded.value = false` (`AquarelleCanvasLayer.tsx:1336`); `adoptSheet` sets it `true` (`:1347`). The Photo Reference Paint commit calls `aquarelleResetSheetRef.current?.()` right after `upsertCachedFrame` and then reloads the cached frame (`PhysicsPaintStudio.tsx:11233`, `:11244`). The cached bytes are content-keyed (`getFrameBlobUrl` → `buildFrameBytesToken`, `useRotoReferenceController.ts:17-31`), so the new stamped bytes mint a new URL → the `underlayUrl` prop changes → `syncUnderlay` re-uploads → `setUnderlay` re-runs the conversion.
- **`clear()` / `resetSheet()` wipe `docTargets()`:** `for (const t of this.docTargets()) if (t !== this.paper) this.g.clearTarget(t);` (`Engine.ts:3161` and `:3190`). The base coefficient targets must **NOT** be in `docTargets()` (`Engine.ts:1303-1325`), otherwise the reset that follows the stamp wipes them. Own them beside `underlayTex` (`private underlayBase: Target | null`), disposed with `underlayTex` (`Engine.ts:3416-3417`) and in `setUnderlay(null)` (`:2260-2266`).
- **`gl.disposeTargets()` frees every `g.target` created — including targets outside `docTargets()`:** `gl.ts:297-301` ("Free every target created so far (used on document re-creation)"). Called from `createDocument:1813` and `restore:2123`. Therefore any document-sized base target created via `g.target` becomes dangling after those paths and must be nulled + re-created/re-converted when `underlayTex !== null`. `resizeDocument:1865/1882` and `applyWhole:1992-1993` instead dispose only the old `docTargets()` and change `dw/dh` — the base target would go stale-sized (leak + wrong uv scale) unless explicitly disposed and re-converted. Cleanest: a single `convertUnderlay()` helper called after upload in `setUnderlay`, and from `allocateTargets()` (or right after each allocate call) when `underlayTex !== null`; null + dispose in `setUnderlay(null)` and `destroy()` (and null the fields before `disposeTargets()` in `createDocument`/`restore`, mirroring `reliefScratch` at `Engine.ts:1804-1812, 2116-2122`).
- **`setUnderlay` re-upload path:** `Engine.ts:2267-2278` reuses the `underlayTex` object and re-uploads with `gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)` then `this.redraw()`. The conversion should run after upload and before `redraw()`. If the underlay image's aspect differs from `dw/dh`, `vUv` sampling in the conversion pass maps document uv → image texel with the same CLAMP_TO_EDGE/LINEAR parameters as the display's read (`uUnderlay` is sampled at document `uv` in `displayFS`), so drawing the conversion full-screen at `dw × dh` reproduces the display's own resampling.
- **Underlay lifecycle with `engine.clear()`:** `setUnderlay` state lives in the engine instance, not the sheet; `clear()` (`Engine.ts:3148-3171`) and `resetSheet()` (`:3183-3199`) do not touch `underlayTex` — and must not touch the base targets either (they are the committed image, valid across resets). Note the stamp flow resets the sheet AFTER inserting the new bytes; the subsequent `syncUnderlay` URL change performs the re-upload + re-conversion.

### F5 — Byte-identity strategy and test pins `[VERIFIED]`

Identity gate (`shaders.ts:1059-1061`): "Adding code to a program shifts the driver's codegen by ~1 LSB even when the new block never runs. The law therefore ships as a PERMUTATION from this ONE generator". So:

1. **Do not add code to the neutral `bristleCarrierFS` / `bristleCanvasFS` / neutral gather program text.** Put the base-aware variants in NEW exports (e.g. `bristleCarrierBaseFS`, `bristleCanvasBaseFS`, and a `base` flag on `bristleGatherSource`) compiled lazily only when `this.underlayTex !== null` (the `gatherProgram` pattern, `Engine.ts:5238-5292`; existing surface/corner/offset permutation sets at `5202-5236`).
2. **`bristleCarrierFS` and `bristleCanvasFS` are sliced by tests** (`scattering.test.ts`):
   - `carrier()` / `gather()` / `snapshot()` slice `SHADERS_SOURCE` between exact export markers: `sliceBetween(SHADERS_SOURCE, 'export const bristleCanvasFS', 'export const bristleCarrierFS')` and `sliceBetween(SHADERS_SOURCE, 'export const bristleCarrierFS', 'export const BRISTLE_GATHER')`. **Do not insert a new export between those markers** — a new export there would enter the slices. Place the new base exports after `BRISTLE_GATHER` (or before `bristleCanvasFS`).
   - `(SHADERS_SOURCE.match(/export const bristleCanvasFS/g) ?? []).length === 1` — use a different export name for the base snapshot.
   - Snapshot pins: `uniform sampler2D uInkA, uInkB, uFixedA, uFixedB, uCover;`, `oA = texture(uInkA, vUv) + texture(uFixedA, vUv);`, `vec3 b = (texture(uInkB, vUv) + texture(uFixedB, vUv)).rgb;`, `oB = vec4(b, texture(uCover, vUv).x);`, and `snapshot()` must not contain `gatherBristle` nor `uNow` — the neutral snapshot must stay exactly as-is.
   - Wetness-shape pin: `(SHADERS_SOURCE.match(/return exp\(-age \/ max\(uWetSeconds, 1\.0\)\) \*/g) ?? []).length === 2` ("one shape per gate") and the exact strings `'return exp(-age / max(uWetSeconds, 1.0)) * clamp(texture(uCover, uv).x / uBodyFloor, 0.0, 1.0);'` and `'return exp(-age / max(uWetSeconds, 1.0)) * min(texture(uSnapB, uv).a / uBodyFloor, 1.0);'` must remain present **exactly once each**. A base-variant `wetAt` written with a different leading form (e.g. `return min(...)` or a separate helper name) does not add a third match; a `bristleGatherSource` base flag must inject the base code via string concatenation while leaving both pinned neutral lines untouched in the source text.
   - `bristleGatherSource` shape pins: the tip slice is `BRISTLE_GATHER.indexOf('float tipMask(vec2 uv){')` → `BRISTLE_GATHER.indexOf('float wetAt(vec2 uv){', start)` (`shaders.test.ts:71-72`) — keep `float wetAt(vec2 uv){` after the tip block in the generator, and keep `uTipStrokeAnchored` etc. appearing exactly once per permutation (`shaders.test.ts:81-91`).
   - `featherNoise.test.ts:448-450` pins that `bristleCarrierFS` declares none of the feather-law uniforms — do not add those to carrier (base uniforms are new names, fine).
3. **No-underlay baseline runs must not compile/select the base permutations** (`this.underlayTex === null` at `Engine` construction and in all probe runs; `probe/medium-engine` never calls `setUnderlay`), so every baseline digest stays exact (neutral-identity and the other `probe/medium-engine` baselines). If the base read were a uniform branch inside the neutral programs instead of permutations, the identity-gate note says bytes could shift ~1 LSB — the permutation route is the sanctioned one.
4. `Engine` program-count pin: the `programs` literal is pinned at twenty-three and every later program was added outside the literal (`Engine.ts:1111-1123` comments). Add the conversion program the same way (outside the literal), lazily if preferred.

### F6 — Lessons from the reverted 2026-11-21 attempt (`8e1364aff` → reverted by `e51c52764`)

`[VERIFIED: git log, reverted commit message]` The revert message records why that attempt failed live: (a) an age-decayed base ("the underlay tap can only stamp the base at the bind and dries out (wetSeconds 7 s)") — the new Locked "Base wetness" makes the base always wet; (b) "At Body 0 the display's Body-weighted 1 - cover also re-multiplies a carried base (near-black composite)" — the new law uses the plain `1 − cover` share, not `1 − cover/floor`, and the union cover weight; (c) that attempt converted per-tap in the carrier only (never touched the gather snapshot / its `wetAt`) — the new Locked "Coefficient conversion" converts once and both carrier and gather read the coefficient textures. Do not reintroduce: `uBaseTapOn`/`uBaseTime` age uniforms, a `1 − clamp(cov/uBodyFloor)` share, or per-tap conversion.

### F7 — Bake / re-render parity facts `[VERIFIED]`

- Bake engines never bind an underlay: no `setUnderlay` exists in `packages/efx-watercolor/src/bake` or `src/adapter` (`grep` gave no hits); the live engine's underlay seam is bound only through `AquarelleCanvasLayer.syncUnderlay`. A re-render's bake replays the stroke script over a blank sheet; `adoptSheet` then sets `aquarelleSheetSeeded = true` → `syncUnderlay` unbinds the underlay (`url = null`) → the pickup base read is off and the sheet's own ink is the pickup canvas (the re-bake arbiter).
- For a stroke-derived committed base, the re-bake's sheet holds the base paint so pickup still works via the sheet. For a **reference-stamped** base (payload-only, not in the stroke script), a re-render's bake sheet does not contain the image unless the durable-base recovery path (`aquarelleDurableBaseByKeyRef` / `recoverAquarelleDurableBase`, referenced at `PhysicsPaintStudio.tsx:11221-11222`) handles it — out of scope for this task's pickup change; acceptance 4 concerns capture merge / reload / re-render keeping the stamped image via the existing durable-base path, not via the pickup read. Flag as an Open Question only.

### F8 — Probe mirror (`probe/pickup-collapse/probe.ts`) must follow the law

The probe's CPU mirror currently encodes the REJECTED model: `baseTap.time` age (`:403`), `share = 1 - clamp01(coverRaw / BODY_FLOOR)` (`:404`), and a `useBase` flag the gather keeps off (`:384-399`). To stay a valid evidential harness it must be updated to the new law: always-wet base (age 0 for the base contribution), `share = 1 − coverRaw` (raw cover, clamped 0..1), `w_eff = cs + ba·share`, `underlayCoeffsCpu` as the conversion-pass oracle, and both carrier and gather arms reading the same base. The gate scenes are `app-live` (blank sheet + `engine.setUnderlay(sheet)`) vs `app-bake` (base in the sheet) at a gap (`--gap`), expecting identical final pixels and a `pickup-0` unmixed control (`probe/pickup-collapse/run.mjs:56-59`).

## Hard guardrails (from CONTEXT, restated)

- KEY = CACHE: never replay strokes; never rebuild a sheet by replaying the script.
- Display law unchanged — no double count; base read follows the same gate as the display underlay (unbound while `aquarelleSheetSeeded`).
- Byte-identical baselines with no underlay bound (`uUnderlayOn` 0): neutral-identity and every `probe/medium-engine` baseline exact.
- Exports and committed captures stay stroke-only: `drawDisplay` only sets `uUnderlayOn` when `target === null` (`Engine.ts:6294`); the pickup base read must not write the base into ink/fixed/cover (it only changes carried colours / deposit mixes of future dabs, and the conversion pass writes its own pair of targets).
- No brush/tip/deposit law changes beyond the pickup canvas read; no new UI.
- `vitest run` only — never watch; do not start the dev server; `.claude/CLAUDE.md` "Please do not run the server".

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| sRGB → 7-coefficient conversion | A JS-side per-pixel loop + CPU upload per underlay | One GPU full-screen pass at `setUnderlay`, emitted tables from `spectralData` (same as `displayBasisGLSL`) | Locked decision; the sheet's coefficient space lives on the GPU; `underlayCoeffsCpu` is the oracle only |
| Coefficient textures lifecycle | Adding base targets to `docTargets()` | Private `underlayBase` disposed with `underlayTex` | `clear()`/`resetSheet()` wipe `docTargets()` — would wipe the base right after the stamp's `resetSheet` |
| Base-aware program selection | A uniform `uBaseOn` branch inside the neutral carrier/gather/snapshot | Separate permutations compiled lazily when `underlayTex !== null` | Identity gate: adding code shifts codegen ~1 LSB even when not run (`shaders.ts:1059-1061`); permutations keep neutral bytes |
| Gather wet/smear law copy | A second gather source for the base | Extend `bristleGatherSource` with a `base` flag | One law, consumers can never drift (`shaders.ts:984-990`) |
| Snapshot cover semantics | Storing the union cover in `oB.a` and recovering sheet cover | Keep `oB.a` = sheet cover; gather computes `cs + ba·(1−cs)` from `snapB.a` and `uBaseB.a` | Sheet cover is not recoverable from the union when `ba → 1`; `bristleCoverFS:2294` also reads `snapB.a` as the sheet cover target |

## Common Pitfalls

1. **Wiping the base right after the stamp.** The Photo Reference Paint commit calls `aquarelleResetSheetRef` → `engine.clear()` (`AquarelleCanvasLayer.tsx:1325-1337`) → `clear()` wipes every `docTargets()` entry (`Engine.ts:3161`). A base target in `docTargets()` is erased at the exact moment the stamped image is committed. Keep it outside `docTargets()` and re-convert on `setUnderlay` / allocate.
2. **Dangling targets after `restore()` / `createDocument()`.** `g.disposeTargets()` (`gl.ts:297-301`) frees EVERY `g.target` created, including non-`docTargets()` targets (`createDocument:1813`, `restore:2123`). Nulling the fields (like `reliefScratch` at `Engine.ts:1804-1812`) and re-converting after `allocateTargets()` when `underlayTex !== null` is required, or the first dab samples a deleted framebuffer.
3. **Stale base on document resize.** `resizeDocument` (`Engine.ts:1848-1903`) and `applyWhole` (`:1987-2002`) change `dw/dh` and dispose only `docTargets()`; a base target left alive would be mis-sized (and wrongly sampled at the new uv scale). Dispose + re-create + re-convert on any doc size change while `underlayTex !== null`.
4. **Breaking the test-slice markers.** `scattering.test.ts` slices between `export const bristleCanvasFS`, `export const bristleCarrierFS`, `export const BRISTLE_GATHER` and pins exact neutral lines + counts (see F5). Insert new exports after `BRISTLE_GATHER`, keep the neutral constants literally unchanged, and avoid a third `return exp(-age / max(uWetSeconds, 1.0)) *` match.
5. **Double-counting the base in the carrier's tap weighting.** The tap weight must be the union `w = cs + ba·share` (not `cs` alone, which gives base-only texels weight 0 → `liftGate` 0 → dead pickup over the image — the exact symptom of this task; and not `cs + ba` unclamped, which can exceed 1 and inflate `canvasAlpha`). Same shape as the display's layer union at `shaders.ts:3403-3405`.
6. **Aging the base.** Re-using `uTimes` / last-touch for base leads to the 7 s dry-out of the reverted attempt. The base contribution must take age 0 (Locked). If a per-texel uniform formula is used, keep the sheet age term untouched for `ba = 0` so no-underlay bytes stay identical.
7. **Forgetting the gather.** The pickup is also applied inside `bristleDepositFS` / `bristleCoverFS` / `bristleCoverLayerFS` via the snapshot and `wetAt` (`shaders.ts:2142-2148`, `2283-2294`, `2754-2763`). A carrier-only change (the reverted attempt) makes preview ≠ pickup and the deposit smear reads a sheet-only canvas. Both must read the same effective canvas.
8. **`bristleSnapshot` is drawn only at Pickup > 0** (`Engine.ts:5555`) — the base snapshot permutation must draw through the same gate so Pickup 0 never samples it (existing `uSmear > 0.0` guard in the gather keeps Pickup 0 byte-identical).
9. **`uBodyFloor` normalisation on the base alpha.** `wetAt` and the solid gate divide by `uBodyFloor` (0.5); `ba` is a raw 0..1 darkness alpha. Do not divide `ba` twice or compare raw `ba` against an un-normalised threshold.
10. **Export leakage.** Only `drawDisplay`'s `underlineLive` (`target === null && mode === MODE.pigment`) binds `uUnderlayOn = 1` (`Engine.ts:6294`); the pickup base read is gated on `underlayTex !== null`, which is only ever true while the app's display gate holds the underlay bound. Never make a stored sheet/export write base coefficients into `ink`/`fixed`/`cover`; the deposit writes carried paint only.

## Code Examples

### Current carrier read (verbatim; `shaders.ts:876-882, 908-925, 957-962`)

```glsl
// wetAt (carrier)
if (uWetMode == 1) {
  float age = max(uNow - texture(uTimes, uv).r, 0.0);
  return exp(-age / max(uWetSeconds, 1.0)) * clamp(texture(uCover, uv).x / uBodyFloor, 0.0, 1.0);
}
return texture(uWet, uv).x * texture(uCover, uv).x;

// three-tap (carrier)
float a0 = texture(uCover, pos - tapUv).x;
float a1 = texture(uCover, pos).x;
float a2 = texture(uCover, pos + tapUv).x;
float w0 = a0;
float w1 = a1;
float w2 = a2;
float wSum = w0 + w1 + w2;
vec4 canvasA = paintA;
vec3 canvasB = paintB.rgb;
float canvasAlpha = 0.0;
if (wSum > 1e-4){
  canvasA = (canvasAt(pos - tapUv) * w0 + canvasAt(pos) * w1 + canvasAt(pos + tapUv) * w2) / wSum;
  canvasB = (canvasAtB(pos - tapUv) * w0 + canvasAtB(pos) * w1 + canvasAtB(pos + tapUv) * w2) / wSum;
  canvasAlpha = wSum * (1.0 / 3.0);
}
float liftGate = smoothstep(0.55, 0.85, clamp(canvasAlpha / uBodyFloor, 0.0, 1.0));
float pickup = clamp(uPickupRate * thirst * uTravel * wet * touch * liftGate, 0.0, 0.75);
```

### Base-aware tap weight + coefficient merge (recommended, to implement in the base permutation)

```glsl
// per tap (base permutation): cs = sheet cover, ba = base darkness alpha, share = 1 - cs
float cs = texture(uCover, tap).x;
float ba = texture(uBaseB, tap).a;            // baseB.a = clamp(1 - min(t)), Locked "Base lift weight"
float share = 1.0 - cs;
float w = cs + ba * share;                    // union cover weight (display layer-union shape)
vec4 c = canvasAt(tap) + texture(uBaseA, tap) * share;         // c_eff = c_sheet + c_base*(1 - cover)
vec3 cB = canvasAtB(tap) + texture(uBaseB, tap).rgb * share;
```

### Base wetness (recommended merge; age 0 for the base term)

```glsl
float age = max(uNow - texture(uTimes, uv).r, 0.0);           // sheet age only
float cs = texture(uCover, uv).x;
float ba = texture(uBaseB, uv).a;
float wet = clamp(
  exp(-age / max(uWetSeconds, 1.0)) * clamp(cs / uBodyFloor, 0.0, 1.0)
  + min(ba * (1.0 - cs) / uBodyFloor, 1.0),                   // always wet: age term 0
  0.0, 1.0);
```

### Conversion pass math (mirrors `spectral.ts:46-68` verbatim)

```ts
// what the GLSL conversion must reproduce per texel (CPU oracle = probe underlayCoeffsCpu)
const lin = srgb.map(v => (v < 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
const w = Math.min(lin[0], lin[1], lin[2]);
const q = lin.map(v => v - w);
const c = Math.min(q[1], q[2]), m = Math.min(q[0], q[2]), y = Math.min(q[0], q[1]);
const rr = Math.min(Math.max(0, q[0] - q[2]), Math.max(0, q[0] - q[1]));
const gg = Math.min(Math.max(0, q[1] - q[2]), Math.max(0, q[1] - q[0]));
const bb = Math.min(Math.max(0, q[2] - q[1]), Math.max(0, q[2] - q[0]));
const abs = PRIMARIES.map(k => -Math.log(Math.max(SPECTRAL_EPSILON,
  w + c * k[0] + m * k[1] + y * k[2] + rr * k[3] + gg * k[4] + bb * k[5])));
const coeffs = BASIS.map(row => row.reduce((s, b, i) => s + b * abs[i], 0));
const baseAlpha = Math.min(1, Math.max(0, 1 - Math.min(srgb[0], srgb[1], srgb[2])));
// GLSL output: oA = vec4(coeffs[0..3]); oB = vec4(coeffs[4..6], baseAlpha);
```

### Engine wiring sketch

```ts
// Engine fields beside underlayTex (Engine.ts:825)
private underlayBase: Target | null = null;         // 2× HALF_FLOAT_RGBA, dw × dh, LINEAR
// new program compiled outside the pinned `programs` literal (Engine.ts:1111-1123 precedent)
// in setUnderlay(source), after texImage2D upload and before redraw():
this.convertUnderlay();
// convertUnderlay(): allocate (dw,dh) if missing/stale, bind uUnderlay (unit 0), draw baseCanvasFS into underlayBase
// setUnderlay(null): dispose underlayBase, null it, delete underlayTex (as today)
// destroy(): dispose underlayBase with underlayTex (Engine.ts:3416-3417)
// after allocateTargets() paths (createDocument/restore/resizeDocument/applyWhole): null underlayBase before
//   disposeTargets and call convertUnderlay() after allocateTargets when underlayTex !== null
```

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | WebGL2 guarantees ≥ 16 texture image units per fragment stage, so units 11–15 (carrier), 12–15 (gather), 5–15 (snapshot) are free | F1 | Low — budgets are read from the bind calls; if a device reports fewer, check `gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)` |
| A2 | A `HALF_FLOAT_RGBA` target pair is adequate precision for the base coefficients (same storage class as the sheet's ink/fixed) | F3 | Low — the sheet itself stores coefficients in HALF_FLOAT_RGBA (`Engine.ts:1224-1225`) |
| A3 | The recommended wet-merge formula (`exp*cs/floor + ba*share/floor` clamped) is the intended reading of "normalized cover weight only, age term 0" | F2 | Medium — exact merge is Claude's Discretion; the planner/executor may choose the per-weight-average or additive variant as long as bare-base = `min(ba/uBodyFloor, 1)` |
| A4 | Keeping the sheet cover in `bristleCanvasBaseFS.oB.a` and computing the union in the gather is acceptable wire-level discretion | F2 | Low — alternative (union in oB.a + separate sheet-cover sampler) is documented in F2 |
| A5 | The photo-reference stamp's new cached bytes mint a new blob URL (`getFrameBlobUrl` content-keyed) so `syncUnderlay` re-uploads and `setUnderlay` re-converts | F4 | Low — `getFrameBlobUrl` keyed on `buildFrameBytesToken(bytes)` (`useRotoReferenceController.ts:17-31`) |

## Open Questions

1. **Base wet-merge exact form (Claude's Discretion).** The three candidate merges (additive-after-floor, per-weight average, max) all give bare-base `min(ba/uBodyFloor, 1)`; only the mixed sheet+base texel differs. Recommendation: additive-after-floor clamped to 1 (shown in F2) — simplest, reduces to today's expression when `ba = 0`.
2. **Reference-stamped base after a full re-render.** A re-render's bake sheet replays the stroke script only; the stamped image lives in the key payload and the durable-base recovery path, not in the stroke script. Acceptance 4's "re-render keeps the stamped image" relies on the existing durable-base recovery (`aquarelleDurableBaseByKeyRef`, `PhysicsPaintStudio.tsx:11221-11222`), not on this pickup read. Confirm during UAT that a stamp + re-render keeps the image (it is pre-existing behavior; this task must not regress it).
3. **Probe update scope.** Whether to update `probe/pickup-collapse/probe.ts` + its scenes in this task (needed for the probe to remain evidence) or to treat the probe as out-of-scope harness — recommended: update the mirror (`underlayCoeffsCpu` stays the conversion oracle; `wetAtUV` takes the new always-wet base law; `app-live` vs `app-bake` final-pixel equality at `--gap 20000`).

## Validation Architecture

`workflow.nyquist_validation` is `true` in `.planning/config.json`; test command: `pnpm --filter efx-motion-editor exec vitest run` (root config `test_command`). Package tests: `pnpm --filter @efxlab/efx-watercolor test` → `vitest run`.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 2.1.9 (`packages/efx-watercolor/package.json` `test: "vitest run"`) |
| Config file | package `vitest` defaults (no dedicated `vitest.config.*` in the package listing) |
| Quick run command | `pnpm --filter @efxlab/efx-watercolor exec vitest run src/playground/scattering.test.ts src/playground/shaders.test.ts` |
| Full suite command | `pnpm --filter @efxlab/efx-watercolor exec vitest run` (+ app: `pnpm --filter efx-motion-editor exec vitest run`) |

### Phase Requirements → Test Map
| Req | Behavior | Test Type | Automated Command | File Exists? |
|-----|----------|-----------|-------------------|-------------|
| Acceptance 1 (yellow over stamped image blends) | Carrier + gather base read yields pickup > 0 over a base-only texel (ba > 0, cs = 0); `liftGate` opens on union cover; `wetAt` base term age-free | unit (shader-source pins + probe mirror) | vitest `scattering.test.ts`/`shaders.test.ts`; live UAT | ✅ existing files; new pins to add |
| Acceptance 2 (same-session blue → yellow unchanged) | `ba = 0` (no underlay) → neutral programs selected, exact same bytes; base permutation's sheet path reduces to the same law | unit (baseline digests) + medium-engine gate | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` | ✅ baseline `probe/medium-engine/baselines/neutral-identity.json` |
| Acceptance 3 (first visit on committed cache picks up base) | `setUnderlay(image)` converts once into two coefficient textures; base permutation selected; carrier/gather read them | integration (probe `app-live` vs `app-bake`) | `node probe/pickup-collapse/run.mjs --label live --scene app-live --gap 20000` vs `--scene app-bake` | ✅ probe harness exists; mirror needs update |
| Acceptance 4 (capture merge / reload / re-render keep the stamp; export unchanged; baselines green) | Export path never sets `uUnderlayOn` (`drawDisplay` `underlayLive`); base targets outside `docTargets()` survive `resetSheet`/`clear`; probe medium-engine baselines exact | unit + medium-engine gates | `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate neutral-identity` (+ any picked scenario); full vitest | ✅ |

### Sampling Rate
- **Per task commit:** targeted vitest on `src/playground/*.test.ts` (shaders/scattering/shaders.test.ts).
- **Per wave merge:** full `vitest run` in `packages/efx-watercolor` + `app`; medium-engine neutral-identity gate.
- **Phase gate:** full suite green before live UAT (UAT is user-side, live).

### Wave 0 Gaps
- [ ] New shader-source pins for the base permutations (conversion pass output layout, base tap weight `cs + ba*(1-cs)`, always-wet base term, gather base `wetAt`) — add to `packages/efx-watercolor/src/playground/scattering.test.ts` or a new `underlayPickup.test.ts` beside it.
- [ ] Probe mirror update in `packages/efx-watercolor/probe/pickup-collapse/probe.ts` (`underlayCoeffsCpu` oracle, `wetAtUV` always-wet base, `app-live`/`app-bake` comparison) — optional per Open Question 3 but recommended for evidence.

## Security Domain

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | — (local desktop app, no auth surface in this change) |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | marginal | The underlay image arrives through the existing `AquarelleCanvasLayer.syncUnderlay` gate which already rejects non-opaque rasters (`isFullyOpaqueRaster`); the new conversion pass reads only that texture with fixed full-screen uv — no user-controlled indexing, no new external input |
| V6 Cryptography | no | — |

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Out-of-bounds texture reads in the conversion/tap code | Tampering | All new samplers use `CLAMP_TO_EDGE` + `LINEAR` like `uUnderlay`/existing targets; uv is the fixed `vUv` and the clamped tap offsets already in use |
| Resource leak (base targets not freed on underlay drop / destroy / resize) | Denial of service (GPU memory) | Own the pair with `underlayTex`; dispose in `setUnderlay(null)`, `destroy()`, and doc-size-change paths (F4) |

## Sources

### Primary (HIGH confidence — opened this session)
- `packages/efx-watercolor/src/playground/shaders.ts` — `bristleCanvasFS:797-805`, `bristleCarrierFS:819-980`, `bristleGatherSource:1069-2060`, gather `wetAt:1637-1647`, `smearWeight:1675-1681`, `bristleDepositFS:2116-2249`, `bristleCoverFS:2267-2297`, `bristleCoverLayerFS:2730-2772`, `coverRead:3403-3405`, display underlay uniforms `3641-3646`, mode-4 underlay branch `3801-3811`, identity-gate note `1056-1068`
- `packages/efx-watercolor/src/playground/Engine.ts` — `underlayTex:825`, constructor programs `1086-1167`, `allocateTargets:1216-1262`, `docTargets:1303-1325`, `setUnderlay:2258-2279`, `clear:3148-3171`, `resetSheet:3183-3199`, `destroy:3402-3419`, `createDocument:1796-1827`, `restore:2105-2135`, `resizeDocument:1848-1903`, `applyWhole:1987-2002`, `carrierPass:5065-5160`, `bindGather:5307-5465`, `bristleSnapshot:5631-5642` (+ call at `5555`), `drawDisplay` underlay bind `6286-6296`
- `packages/efx-watercolor/src/playground/gl.ts` — `target:84-118`, `draw:147-159`, `bindTex:176-181`, `disposeTarget/disposeTargets:291-301`
- `packages/efx-watercolor/src/playground/spectral.ts` — `uncompand:17`, `reflectance:46-56`, `pigmentFromHex:59-68`, `coeffsToLinear:74-83`, `coeffsOpacity:100-103`, `displayBasisGLSL:189-207`
- `packages/efx-watercolor/src/playground/spectralData.ts` — `SPECTRAL_EPSILON:11`, `PRIMARIES:14`, `BASIS:17`, `DISPLAY_BANDS:20`, `DISPLAY_RGB_WEIGHTS:23`
- `packages/efx-watercolor/probe/pickup-collapse/probe.ts` — `underlayCoeffsCpu:296-317`, `baseAlphaAt:377-380`, `wetAtUV:387-414`; `run.mjs:1-60`
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — `syncUnderlay:1039-1069`, `resetSheet:1330-1337`, `adoptSheet:1344-1353`
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — stamp commit / reset / reload `11220-11250`
- `app/src/components/physic-paint/hooks/useRotoReferenceController.ts` — `getFrameBlobUrl:10-31`

### Secondary (MEDIUM confidence — code reads / grep / git)
- `packages/efx-watercolor/src/playground/scattering.test.ts` — pins on carrier/gather/snapshot texts (`1250-1335`, `900-960`, `1085-1130`)
- `packages/efx-watercolor/src/playground/shaders.test.ts` — tip-slice pin (`71-91`)
- `packages/efx-watercolor/src/playground/featherNoise.test.ts:448-450` — carrier free of feather uniforms
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — `--gate` usage, baselines directory listing
- git `8e1364aff` / `e51c52764` — reverted base-tap attempt and its revert message
- `.planning/quick/261217-h8y-…/261217-h8y-CONTEXT.md` — locked decisions, direction, guardrails

### Tertiary (LOW confidence)
- None material. (`[ASSUMED]` items listed in Assumptions Log.)

## Metadata

**Confidence breakdown:**
- Read sites / gates / units / lifecycle: HIGH — every line quoted above was opened this session
- Combination law: HIGH for the locked parts (`c_eff`, union cover, `1 − min(t)` alpha, always-wet base); MEDIUM for the exact wet-merge formula (discretion)
- Test pins / byte-identity constraints: HIGH — pins read from the test sources
- Probe mirror status: HIGH — read `probe.ts` mirror lines

**Research date:** 2026-12-17
**Valid until:** 2026-12-31 (fast-moving engine surface; re-verify pins if the tree moves)
