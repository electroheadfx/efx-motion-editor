---
name: efx-paint-emboss-light
description: EFX paint emboss and light laws — per-document LightSettings (azimuth 0..360, elevation 0..90, intensity 0..4, whole degrees; DEFAULT_LIGHT 35/39/1 while the sheet grain keeps its baked 130/38 paper light), the relief/thickness map deposited per dab, the one-source shading law with the view-fixed Blinn half-vector and the specular sheen folded before the single clamp, the exact neutral identities, the decal emboss extension (uDecalNormal / uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN nShade, the relief-shade export mode 5), the 16-texture-unit display sampler budget, the acrylic Emboss 0..5 row as the per-stroke amplitude (written into the RG16F surface marker's G lane at paint time, applied once per texel in the display), and the progressive per-stroke Replace law (reliefReplace 0..100, the pre-deposit erode gate, uLayerReplace on merge pass 3 and live reliefAt, probe scene relief-replace-pair). Keywords: emboss, per-stroke Emboss, RG16F surface marker, uMarkerGain, uSolidLiveGain, relief, thickness, sheen, specular, Blinn, spec half vector, light, azimuth, elevation, intensity, cavity, gloss, shading, DEFAULT_LIGHT, flat field, bump, shade, hue tint, whole-colour shade, relief flat on photo colours, decal emboss, decal normal detail, uDecalNormal, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, nShade, reliefShade, mode 5, texture unit budget, 16 samplers, MAX_TEXTURE_IMAGE_UNITS, Replace, progressive Replace, reliefReplace, pre-deposit erode, uLayerReplace, relief-replace-pair, bristleReliefErode, reliefErode, strokeLayerReliefFS. Load before touching the light panel, the emboss shading, the relief field, the decal emboss block, the display sampler list, the sheen constants, or the Replace law. The solid-surface study shade (hue tint, studyShade, cavity) lives in Skill("efx-paint-solid-bristle") references/surface-law.md; decal relief depth / normal / AO / fold / ghost preview: Skill("efx-paint-decal-relief").
---

# EFX Paint — Emboss and its specular sheen (shipped 2026-11-28)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). Solid-surface study shade (the hue tint that
deepens shaded paint in its own hue, `studyShade`, cavity, the surface marker):
`Skill("efx-paint-solid-bristle")` → `references/surface-law.md`.

**Light state.** Per paint-layer document `LightSettings` in DEGREES
(`azimuth` 0..360 wrapped, `elevation` 0..90, `intensity` 0..4), render-only:
never in a stroke payload or a params snapshot. `Engine.drawDisplay` converts
once to radians and builds the Blinn half-vector. The ONE default is the
package's `DEFAULT_LIGHT = { azimuth: 35, elevation: 39, intensity: 1 }` (the
artist's 2026-12-19 ruling, whole degrees). It no longer reconstructs
the light `paperLightFS` bakes into the paper, `normalize(-0.5, 0.6, 0.62)`
(≈ 129.8° / 38.45°): the sheet grain keeps its own baked paper light and only
the PAINT light follows the panel — do not "align" them without a probe and an
artist decision. The Studio never retypes the triple; an absent document light
resolves to `DEFAULT_LIGHT`.

**Thickness = the emboss map.** A document R16F `relief` field, deposited
additively per dab by `reliefFS` (watercolor: the same tip mask, dry
re-threshold and jitter as `stampFS`; pure thickness since 261220-gs6 — no
paper-tooth term) or `bristleReliefFS` (bristle: the gather's own coverage).
The paper tooth is display-time and thickness-gated (`reliefTooth` /
`toothVisibility`, `TOOTH_BURIAL_THICKNESS` 0.008): it wraps the four emboss
taps in `displaySource`, full on thin paint and buried at solid film;
pigment granulation shapes neither. The engine-side `emboss` param
is SIGNED (negative erodes through the Lift law); the acrylic-context UI row
offers 0..5 and watercolor never renders the row.

**Emboss is a per-stroke amplitude (quick 261220-ibm).** The acrylic Emboss
0..5 row is the stroke's own gain: at paint time `surfaceGain()` (clamped
Emboss / `SOLID_EMBOSS_REFERENCE`) rides the RG16F surface marker's G lane
(`bristleMarkerFS` per dab, merge pass 4 `strokeLayerMarkerFS` via
`uMarkerGain`; the live layer arm unions the live gain through
`uSolidLiveGain`). The surface display computes the per-texel amplitude
`solidAmp = marker.g / max(marker.r, 1e-5)` and applies it once per texel
across the study block, hue tint, paper tint and glint; gain 0 renders the
flat study shade. The signed emboss dig (`reliefDig`, Cmd+drag) is untouched;
`uMarkerGain` / `uSolidLiveGain` are float uniforms, so the 16-texture-unit
display sampler budget (11/15/12/16) is unchanged.

**Progressive Replace (quick 261220-owk).** The Medium-only `Replace` row
(`AQUARELLE_PARAM_ROWS` `{ key: 'reliefReplace', label: 'Replace', group:
'relief', paint: BRISTLE_MEDIA, min: 0, max: 100 }`, default 0 on every medium
record and preset bag, hidden in the Watercolor context) is the canonical
0..100 per-stroke level of the underlayer's relief; `toEngineParams` maps it
to the engine λ (`reliefReplace` = canonical/100 clamped 0..1). The unified
law is `c' = c·(1 − λ·a) + a·reliefAmount`: the existing erode primitives
(`bristleReliefErode` / `reliefErode`, blend ZERO / ONE_MINUS_SRC_COLOR,
amount = λ) run BEFORE the deposit draw inside `if (reliefAmount > 0)`; λ = 0
skips the erode draw entirely (byte-identical additive deposit); λ = 1 planes
the underlayer through coverage a and leaves the dab's own slab; partial
values level partially. Layer path: `bristleReliefErode` targets `layerRelief`
when the layer is open; merge pass 3 `strokeLayerReliefFS` and the live
`reliefAt` both compute `relief_S·(1 − uLayerReplace·aEff) + ...` from the
float uniform `uLayerReplace` bound from `this.params.reliefReplace`. Undo
rides the dab's own touch; `uLayerReplace` is a float uniform, so the
16-texture-unit display sampler budget (11/15/12/16) is unchanged; new
shader, target or sampler: none; probe scene `relief-replace-pair`.
UAT APPROVED (artist) 2026-12-20. Artist follow-up ruling: the `Replace` row
is slated to leave the top bar — pen pressure drives λ in a follow-up quick
(see `SPECS/v2.2.1/GSD-QUICK-PROMPT-01-pressure-replace.md`); the law above
stays the contract.

**Shading law (one source, `displaySource`).** One document texel of central
difference, fixed `RELIEF_BUMP = 1.0` (never zoom-scaled):

    litDelta  = uLightIntensity * (dot(n, L) - L.z) * uReliefBump * EMBOSS_GAIN (2.3)
    specDelta = uLightIntensity * uReliefBump * smoothstep(0.05, 0.35, c)
                * EMBOSS_SPEC_GAIN (1.0)
                * max(pow(max(dot(n, H), 0), 16) - pow(H.z, 16), 0)
    shade     = clamp(1.0 + (litDelta + specDelta) * (1.0 - uFlat), 0.0, EMBOSS_SHADE_MAX (1.5))

`H = normalize(L + V)` with `V = (0,0,1)` is built ONCE per draw in
`Engine.drawDisplay` and uploaded as ONE `uniform vec3 uSpecHalf` — never
normalized per fragment. The sheen reuses the five relief taps already
sampled; it adds no fetch, sampler or texture unit. The fold happens BEFORE
the single clamp on the ONE `shade`: `displayFS` (exports, mode 0/1/2/3/4, the
amount-0 path), `displayLayerFS` (live stroke layer), the cached-base
round-trip and mode-4 alpha inherit it by construction. **Alpha is never
scaled by the light** — it derives from the unshaded `tMin`.

**Exact neutral identity.** Flat field (both pow operands are the same
evaluation), `uLightIntensity` 0, `uReliefBump` 0, `uFlat` 1 (region pick),
or zero thickness (the block is guarded by `if (c > 0.0)`) all leave the
render identical. The zero subtraction is deliberately AFTER the exponent —
a literal `max(dot(n,H) - H.z, 0)` under a 16th power is ~1e-12 and would
never render — and `pow(H.z, g)` is never precomputed on the CPU (ulp drift
would break the exact flat-field zero).

**What the sheen can be.** A pigment/transmittance LIFT (a sheen): the
multiply compositor cannot exceed the fond, so a true additive white glint is
out of scope. The highlight is brightest on thick crests (`smoothstep(0.05,
0.35, c)` keeps thin films clean of 1-texel speckle). Per-medium gloss
(watercolor matte vs acrylic gloss) is DEFERRED — the engine has no medium
identity. `EMBOSS_SPEC_*` are calibration start values the artist's live UAT
may retune; light intensity scales the diffuse AND the sheen together, so
reduce the sheen alone only through the spec constants. UAT approved live
2026-11-28 ("excellent résultat").

## Decal emboss (Phase 67)

The same emboss block also lights a deposited decal normal detail
(`Skill("efx-paint-decal-relief")`): `n = normalize((l − r)·bump + dn.x,
(b − t)·bump + dn.y, 1)` with `dn = texture(uDecalNormal, uv).rg ·
DECAL_NORMAL_GAIN` when `uDecalNormalOn > 0.5`, else 0. The diffuse shade
reads a STEEPER normal (`nShade`, its xy scaled by `DECAL_SHADE_GAIN = 8`)
while the crest glint keeps the unscaled `n`. `uDecalNormalOn` 0 (no raster)
keeps the term at exact zero — byte-identical to the pre-decal shader.
`exportCanvas('reliefShade')` (mode 5) writes the baked shade raster for the
photo fold: R = `floor(128 + (shade − 1)·128 + 0.5)`, G = `clamp01(glint)`.

**Sampler budget.** Every display variant must stay ≤
`MAX_TEXTURE_IMAGE_UNITS` (16) — a 17th sampler fails the GL LINK inside
`drawDisplay` and kills the live paint render. The live surface+layer variant
omits `uDecalNormal` (`decalNormalDetail = !(layer && surface)`); counts are
displayFS 11 · displayLayerFS 15 · displaySurfaceFS 12 ·
displaySurfaceLayerFS 16, pinned in `decalNormal.test.ts`.

## Seams and files

| Concern | File |
| --- | --- |
| Emboss / sheen / light | `shaders.ts` (`displaySource` emboss block, `EMBOSS_GAIN`/`EMBOSS_SHADE_MAX`/`EMBOSS_SPEC_*`, `uSpecHalf`, `uDecalNormal`/`uDecalNormalOn`/`nShade`, mode 5), `Engine.ts` (`DEFAULT_LIGHT`, `setLight`/`getLight`, `RELIEF_BUMP`, the `drawDisplay` half-vector), `emboss.test.ts`, `decalNormal.test.ts` (decal normal + budget pin) |
| Progressive Replace (`reliefReplace` / Replace row / `uLayerReplace`) | `params.ts` (canonical key → λ = canonical/100 clamped 0..1, `reliefReplace` always returned), `mediums.ts`/`brushes.ts` (default 0 on every medium record and preset bag), `Engine.ts` (`Params`/`DEFAULT_PARAMS`, `const replace = P.reliefReplace`, the pre-deposit erode pair `bristleReliefErode`/`reliefErode` inside `if (reliefAmount > 0)`, the `bristleReliefErode` layer branch to `layerRelief`, merge pass 3 + `drawDisplay` `uLayerReplace` binds), `shaders.ts` (`strokeLayerReliefFS` Replace law + `uniform float uLayerReplace`, `reliefAt` layer arm), `relief.test.ts`/`params.test.ts`/`mediums.test.ts`/`brushes.test.ts`/`shaders.test.ts`/`edgeBlur.test.ts`, app `aquarelleRecordState.ts`/`aquarelleParamVisibility.ts`/`PhysicsPaintTopBar.tsx` (the Medium-only Replace row beside Emboss), probe scene `relief-replace-pair` |
| Decal relief depth / normal / AO / fold / ghost preview | `Skill("efx-paint-decal-relief")` |

## Verification gates

- Emboss/sheen law: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/emboss.test.ts` — one CPU half-vector uniform, five relief
  taps reused, exact neutral identity (flat / intensity 0 / bump 0 / uFlat 1 /
  zero thickness), the fold before the clamp, alpha untouched, both display
  variants identical. Live rows approved 2026-11-28: crest sheen, thin films
  clean, live = committed, region pick hides it, intensity 0 = unlit look;
  the artist's `DEFAULT_LIGHT` 35/39/1 (the grain keeps its own baked light)
- Progressive Replace (quick 261220-owk): `pnpm --dir packages/efx-watercolor
  exec vitest run src/playground/relief.test.ts src/playground/shaders.test.ts
  src/playground/params.test.ts src/playground/mediums.test.ts
  src/playground/brushes.test.ts src/playground/edgeBlur.test.ts` — the
  canonical key + λ mapping, default 0 on every bag, the erode drawn strictly
  before the deposit inside `if (reliefAmount > 0)`, λ = 0 skips the erode
  draw, the layer path `uLayerReplace` binds and formula literal; probe gate:
  `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-replace-pair --scenario relief-replace-pair` (overlapping strokes at
  λ 0 / 50 / 100, lone twin rows, pair-0 > 1.5× lone-0, ratios at 50/100
  inside [0.85, 1.15], ordered peaks, row switch and replay digests equal,
  absent-key pair equals row 0, layer pair ordering + switch digest, the
  live/committed screen digests recorded as evidence only). Live UAT rows
  (user-side, pending): live, committed, re-render (Apply / Play / undo-redo /
  export) surfaces named in the quick SUMMARY.
- A probe scene for any touched shading path through the real engine, plus a
  live UAT row naming the exact surface (live / committed / re-render).
