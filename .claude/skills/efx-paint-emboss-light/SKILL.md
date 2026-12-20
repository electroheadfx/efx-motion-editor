---
name: efx-paint-emboss-light
description: EFX paint emboss and light laws — per-document LightSettings (azimuth 0..360, elevation 0..90, intensity 0..4, whole degrees; DEFAULT_LIGHT 35/39/1 while the sheet grain keeps its baked 130/38 paper light), the relief/thickness map deposited per dab, the one-source shading law with the view-fixed Blinn half-vector and the specular sheen folded before the single clamp, the exact neutral identities, the decal emboss extension (uDecalNormal / uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN nShade, the relief-shade export mode 5), the 16-texture-unit display sampler budget, and the acrylic Emboss 0..5 row as the per-stroke amplitude (written into the RG16F surface marker's G lane at paint time, applied once per texel in the display). Keywords: emboss, per-stroke Emboss, RG16F surface marker, uMarkerGain, uSolidLiveGain, relief, thickness, sheen, specular, Blinn, spec half vector, light, azimuth, elevation, intensity, cavity, gloss, shading, DEFAULT_LIGHT, flat field, bump, shade, hue tint, whole-colour shade, relief flat on photo colours, decal emboss, decal normal detail, uDecalNormal, uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, nShade, reliefShade, mode 5, texture unit budget, 16 samplers, MAX_TEXTURE_IMAGE_UNITS. Load before touching the light panel, the emboss shading, the relief field, the decal emboss block, the display sampler list, or the sheen constants. The solid-surface study shade (hue tint, studyShade, cavity) lives in Skill("efx-paint-solid-bristle") references/surface-law.md; decal relief depth / normal / AO / fold / ghost preview: Skill("efx-paint-decal-relief").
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
| Decal relief depth / normal / AO / fold / ghost preview | `Skill("efx-paint-decal-relief")` |

## Verification gates

- Emboss/sheen law: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/emboss.test.ts` — one CPU half-vector uniform, five relief
  taps reused, exact neutral identity (flat / intensity 0 / bump 0 / uFlat 1 /
  zero thickness), the fold before the clamp, alpha untouched, both display
  variants identical. Live rows approved 2026-11-28: crest sheen, thin films
  clean, live = committed, region pick hides it, intensity 0 = unlit look;
  the artist's `DEFAULT_LIGHT` 35/39/1 (the grain keeps its own baked light)
- A probe scene for any touched shading path through the real engine, plus a
  live UAT row naming the exact surface (live / committed / re-render).
