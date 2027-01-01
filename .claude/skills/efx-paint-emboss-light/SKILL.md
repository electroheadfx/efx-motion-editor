---
name: efx-paint-emboss-light
description: EFX paint emboss and light laws — per-document LightSettings (azimuth 0..360, elevation 0..90, intensity 0..4; DEFAULT_LIGHT 35/39/1), the relief/thickness map deposited per dab, the one-source shading law (view-fixed Blinn half-vector, specular sheen before the single clamp, exact neutral identities), the decal emboss extension (uDecalNormalOn, DECAL_NORMAL_GAIN, DECAL_SHADE_GAIN, relief-shade export mode 5), the 16-texture-unit display sampler budget, the acrylic Emboss 0..5 row, and the thickness-domain laws: progressive Replace, grain leveling, pressure taper, pressure-thickness gain, paper emboss, edge-thickness ridge, water dilution, round-1 display. Keywords: emboss, light, relief, thickness, shading, sheen, specular, Blinn, LightSettings, reliefReplace, MEDIUM_BURIAL_THICKNESS, evalBase, uBurialOn, reliefTaper, reliefPressure, thicknessGain, uPaperEmboss, reliefEdge, RIDGE_GLSL, uRidgeAmount, reliefDilute, uPaperFond, fondComp. Full laws in SKILL.md. Study shade: efx-paint-solid-bristle references/surface-law.md; decal relief: efx-paint-decal-relief. Load before touching the light panel, the emboss shading or relief field, the sampler list, the Replace law, or any thickness-domain law.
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

**Medium relief depth — the grain-burial + equalization laws (quick 261222-fhh).**
The Medium surface responses read a per-response burial thickness
(`MEDIUM_BURIAL_THICKNESS`, `burialThickFor`: e.g. `bristle-acrylic` 0.0084,
`bristle-impasto-soft` 0.0250, `bristle-fiber-soft` 0.0040, legacy 0.008) from
the RGBA16F marker's B lane and close the paper tooth with `visRelief(T, b)`
(tooth height, closes at 1.0·b) and `visColorFn(T, b)` (colour paper grain,
closes at 1.45·b); `paintedWeight(t, b)` weights the 9-tap old-relief mean
`sampleOldMean`. The deposit burial lives in `SOLID_HEIGHT`
(`bristleGatherSource`, surface permutation only) behind ONE `uBurialOn > 0.5`
gate (`isSurfaceBristleResponse && emboss > 0 && reliefReplace > 0`), reading
`uReliefRead` / `uHasReliefRead` / `uSolidBurialThick` / `uReliefPressure`;
`buryPress = smoothstep(0.25, 0.60, uPressure)`, `buryGain =
clamp(uReliefPressure, 0, 1)`, `buryFromPress = (buryGain <= 0.5 ? 2·buryGain·buryPress
: buryPress + (2·buryGain − 1)·(1 − buryPress)) · interiorMask` (quick 261222-sdc:
the ramp shares the taper's 0.25 / 0.60 anchors; quick 261225-gdd: the ramp
rides the thickness gain — `uReliefPressure` is declared once in
`SOLID_GATHER_UNIFORMS` (surface gather only) and bound in `bindGather` from
`clamp(this.params.reliefPressure, 0, 1)`; gain 0 → 0 burial whatever the
contact pressure, 0.5 → bit-identical to the ramp, 1 → `interiorMask`;
`interiorMask` stays outside the gain; `uPressure` is the contact pressure).
Law 2 equalizes the old
relief through `evalBase(tS, tAvgS, cov, repW, lvl, keep)` with
`LEVEL_BASE = 0.85` and `REPLACE_KEEP_BASE = 0.92` (layer path:
`strokeLayerReliefFS` behind `uLevelActive`, `liveReliefEq`; direct path:
`bristleReliefUnifiedFS` MRT, `evalBase` telescoping `dBase` — never reads
`tCur`). **Thickness pressure taper (quick 261222-sdc).** `reliefTaper(p) =
0.28 * smoothstep(0.25, 0.60, p) + 0.72 * smoothstep(0.60, 1.0, p)` in
`toothGate.ts` (`RELIEF_TAPER_LOW` 0.28, `RELIEF_TAPER_P_LO` 0.25,
`RELIEF_TAPER_P_HI` 0.60, `RELIEF_TAPER_HIGH` = 1 − LOW): 0 below p = 0.25
(a light pen lays no thickness), 0.28 at p = 0.60 (the T_bury anchor), 1
exactly at p = 1. Engine `reliefAmount` uses `reliefPress =
thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both the normal and
smoothRelief dig sites (quick 261225-gdd: `basePress = bristle ?
ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)` in the brush branch,
`reliefTaper(pr)` in the smoothRelief dig; solid responses read R = 1; at the
default `P.reliefPressure` 0.5 `thicknessGain(0.5, r) === r` bit-for-bit;
`EMBOSS_PRESS_FLOOR` deleted); the pigment conc law and the pressure-free solid
arms are untouched. **UAT
round-1 Studio-screen display law.** The Studio composites the DOM fond ×
the tracks group with `mix-blend-mode: multiply`; modes 4 / 2 return BEFORE
the Law 1 paper section, so `uPaperFond` + `fondComp` pre-compensate the
surface display against the aligned DOM fond (`lit = min(targetSrb /
max(fondSrb, 1e-4), 1)`), `neutralGate` adds `&& uPaperFond < 0.5` (the
Medium relief crest light, quick 270101-kz9, adds `&& crestLift == 0.0` on
the surface arm only — the neutral guard is unchanged),
`paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned` on the
Engine + the `engineAdapter` `paperFondAligned` option (created engines
only). Full law, uniforms, targets and the `uReliefRead` bind rule:
`Skill("efx-paint-decal-relief")` (relief grain leveling). Probe gate:
`node packages/efx-watercolor/probe/medium-engine/run.mjs --gate tooth-burial
--scenario tooth-burial` (v3 rows 1-12; row 8 `corrScreenPaperLuma`
diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11
`edge-ridge`, row 12 `water-dilute`).

**Emboss is a per-stroke amplitude (quick 261220-ibm) — paint relief only (quick 261222-tgt).** The acrylic Emboss
0..5 row is the stroke's own gain: at paint time `surfaceGain()` (clamped
Emboss / `SOLID_EMBOSS_REFERENCE`) rides the RG16F surface marker's G lane
(`bristleMarkerFS` per dab, merge pass 4 `strokeLayerMarkerFS` via
`uMarkerGain`; the live layer arm unions the live gain through
`uSolidLiveGain`). The surface display computes the per-texel amplitude
`solidAmp = marker.g / max(marker.r, 1e-5)` and applies it once per texel to
the PAINT relief only — the T term of `solidSurfC`, `solidPaint`, the study
shade (hue tint), occlusion, glint and the Medium relief crest light
(quick 270101-kz9, `RELIEF_CREST_GAIN`); gain 0 renders the paint relief flat
while the paper tooth still shows at `uPaperEmboss`. The signed emboss dig
(`reliefDig`, Shift+drag) is untouched; `uMarkerGain` / `uSolidLiveGain` are
float uniforms, so the 16-texture-unit display sampler budget (11/15/12/16) is
unchanged.

**Paper emboss is PAPER-LEVEL (quick 261222-tgt).** `uPaperEmboss` is a
surface-only uniform (declared once in both surface variants, never in
`displayFS` / `displayLayerFS`), default 0.3, bound per draw by
`Engine.setPaperEmboss` (clamp 0..2, non-finite → 0.3, compare-then-write with
redraw; `getPaperEmboss()` reads it) after the `uPaperFond` bind. The brush
Emboss (`solidAmp`) scales the paint relief only; the paper tooth rides
`uPaperEmboss` — the `solidSurfC` paper term (`uPaperEmboss * tooth *
uSolidPaperDepth * 6.0 * visC`) and the `paperCol` 0.035 tooth component
through the correction form (`paperCol *= 1.0 + (1.0 - uFlat) * solidW *
(solidAmp * ((0.976 + 0.035 * mix(0.5, solidTooth(uv), gPaper)) * (1.0 + 0.10
* (shade - 1.0) - 0.25 * occ * uLightIntensity) - 1.0) + (uPaperEmboss -
solidAmp) * 0.035 * mix(0.5, solidTooth(uv), gPaper));`). At solidAmp 1 /
uPaperEmboss 1 the law is bit-identical to the pre-split law; Emboss 0 leaves
the paint relief flat while the paper tooth still shows at uPaperEmboss (the
deliberate identity change). The per-document Paper tab "Paper emboss"
SliderStepper (0..2, default 0.3, mixed-case label) feeds it through the
grainStrength / grainScale seam (`paperEmboss` on the document fallback + roto
metadata, normalized to 0.3; live getter → `Engine.setPaperEmboss`; bake paper +
play script renderer + roto frame draw); the aquarelle bake fingerprint carries
`|emb:${paperEmboss ?? 0.3}` (one-time cache rotation); probe row 10
`emboss-paper-invariance` proves the split (held-field twin + real-sheet
calibration). Deposit, gather and Pen 1B are byte-unchanged — Pen 1B is NOT a
surface response and never reads `uPaperEmboss` (its paper emboss is 0: the
neutral arm, `reliefTooth`).

**The Medium edge-thickness ridge (quick 261222-vo7) — a raised lip on the relief
deposit.** Surface responses only: the canonical `reliefEdge` 0..100 key
defaults to 20 on the eight Medium surface brush presets and 0 on Pen 1B (not a
surface response) and the legacy records; `params.ts` maps it to
`Params.reliefEdge` 0..1 (`clamp01(canonical / 100)`). `edgeTerm = uAmount *
uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e` with `e =
ridgeEdge(across, a, uTiltAcross)` = `smoothstep(1 − RIDGE_WIDTH, 1, |across|)
* a * clamp(1 + TILT_ASYMMETRY * tiltAcross * sign(across), 0, 2)`
(`RIDGE_GLSL`: `RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8,
`RIDGE_PRESS_POW` 2; `across = dot(rp, uAxis) / uRadius`) — a tip-aware band on
the outer 18 % of the dab on top of the deposit. **Pressure split (artist UAT
revision 2026-12-23):** `ridgePress(p) = pow(clamp(p, 0, 1), RIDGE_PRESS_POW =
2)` scales ONLY the edge and is fed the AUTHORED stroke pressure through
`uEdgePress` (never the gather's `uPressure` — that is the contact pressure,
pinned at 1 by Medium's pressureLink 0, so `ridgePress(uPressure)` would be
inert); the base keeps `reliefTaper` with a gentle edge split above
`RELIEF_TAPER_P_HI` — `ridgeBasePress(p, reliefEdge)` = `reliefTaper(p)` when
`reliefEdge <= 0` or `p <= P_HI`, else `reliefTaper(p) * (1 −
RIDGE_BASE_SPLIT (0.25) * clamp01(reliefEdge) * smoothstep(P_HI, 1,
clamp01(p)))`; `uReliefEdge` 0 leaves the deposit byte-identical (identity).
Three deposit paths carry it: the direct unified path (`bristleReliefUnifiedFS`:
`oRelief = vec4(max(0, tCur + dBase + uAmount * a + edgeTerm), 0, 0, 1)`),
the historical relief (`bristleReliefFS`: `o0 = vec4(uAmount * a + edgeTerm)`)
and its four surface permutations (inherit via the `BRISTLE_GATHER` replace;
`Gathered` is NOT widened), and the layer path (`bristleReliefPass(...,
P.reliefEdge, clamp(pr, 0, 1))` → `layerRelief` → merge pass 3
`strokeLayerReliefFS` + `liveReliefEq`; live = committed). `bristleReliefErode`
binds `uReliefEdge` 0 and `uEdgePress` 0 and the `smoothRelief` dig
(`reliefDig`) never carries it — erosion is untouched. The tilt law: the
recorded pen sample tilt `tx` / `ty` (`s.tiltX` / `s.tiltY`, always recorded in
`processInput`; `s.azimuth = atan2(−ty, tx)` updates above hypot 12;
`HeldDab.tiltX` / `.tiltY`) is snapshotted at `stamp` (`dabTiltX` / `dabTiltY`)
and `bindGather` binds `uTiltAcross = tiltAcross(dabTiltX, dabTiltY,
−sin(angle), cos(angle))` right after `uAxis` — TS twin `tiltMagnitude(tx, ty)
= m <= TILT_THRESHOLD_DEG (12) ? 0 : min(1, m / TILT_MAG_REFERENCE (60))`,
`tiltAcross = mag * dot((tx, −ty) / m, axis)`. Vertical pen / mouse →
`uTiltAcross` 0 → left/right symmetric; a tilted pen leans the lip toward the
tilt (side 1.8 vs 0.2, ratio 9 at ±1, clamped 0..2). The `Edge thickness` row
lives in the Paint tab's Relief group beside Emboss (`AQUARELLE_PARAM_ROWS`,
acrylic paint context only, 0..100, canonical key; moved off the Render tab by
the artist UAT revision 2026-12-23 — `RightPanelLightTab.tsx` carries Replace
alone). **Ridge height calibration (revision 2, artist UAT 2026-12-23):**
`RIDGE_GAIN` 2.0 → 128.0 — the rim band's thickness feeds the gather's
deposit-burial feedback (`buryFromFilm = smoothstep(0.05·b, b, tPrev)`), so the
measured response is strongly sub-linear: probe row 11 l100 contrast at
p = 1: acrylic 0.265 → 0.624, impasto-hard 0.256 → 0.278 (on its plateau —
its interior is already 0.083 thick, rim band buried). pressureSplit stays
monotone (rises 0.077 acrylic / 0.028 impasto-hard vs monotoneTol 1e-3),
`RIDGE_PRESS_POW` unchanged 2. Full law, Engine binds and probe row 11: `Skill("efx-paint-decal-relief")`.

**Medium pressure-thickness gain (quick 261225-gdd) — reliefPressure owns how pressure adds paint thickness.** Canonical `reliefPressure` 0..100 (Paint tab Relief group `Pressure thickness` row after Edge thickness, `BRISTLE_MEDIA` only; the 8 Medium surface presets and Pen 1B default 50, legacy 50) → `Params.reliefPressure` 0..1 (`clamp01(canonical / 100)`). `thicknessGain(t, r)` in `toothGate.ts` (`RELIEF_PRESSURE_DEFAULT` 0.5): `t <= 0.5 -> 2t·r`; `t >= 0.5 -> r + (2t − 1)(1 − r)`; anchors 0 → 0, 25 → 0.5 R, 50 → R bit-for-bit, 75 → 0.5 + 0.5 R, 100 → 1; non-finite t → r. `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both reliefAmount sites (brush + smoothRelief dig); solid responses (R = 1) read 0 → 0, 25 → 0.5, 50 → 1, 75 → 1, 100 → 1; `reliefTaper` stays the ONE deposit pressure authority. The `SOLID_HEIGHT` gather burial ramp rides the same gain through `uReliefPressure`: `buryPress = smoothstep(0.25, 0.60, uPressure)`, `buryGain = clamp(uReliefPressure, 0, 1)`, `buryFromPress = (buryGain <= 0.5 ? 2·buryGain·buryPress : buryPress + (2·buryGain − 1)(1 − buryPress)) * interiorMask` (interiorMask outside; 0 → 0 burial whatever the contact pressure, 0.5 → bit-identical to today, 1 → interiorMask whatever the pressure), `uniform float uReliefPressure;` declared once in `SOLID_GATHER_UNIFORMS` (surface gather only — neutral / extended gathers stay byte-identical) and bound in `bindGather` from `clamp(this.params.reliefPressure, 0, 1)`. The edge-thickness ridge is exempt: `uRidgeAmount` carries the pre-gain `ridgeAmount` and replaces `uAmount` inside `edgeTerm` (`bristleReliefFS` + `bristleReliefUnifiedFS`, surface permutations inherit; bound at the direct unified site + `bristleReliefPass(..., ridgeAmount)`, 0 at `bristleReliefErode`); the positive deposit gate is `reliefAmount > 0 || (bristle && ridgeAmount > 0)` so the ridge still draws at 0; `ridgePress` is the only exempt pressure curve. Play-script record/replay rides `AQUARELLE_GLOBAL_KEYS` + `stored.params` (old bags fall back to 50). Full law: `Skill("efx-paint-decal-relief")`.

**Water dilution law (quick 261223-nih) — the wet tools erode thickness on their wet footprint.**
`dilute = clamp(RELIEF_DILUTE_GAIN 0.25 * wetAmount, 0, RELIEF_DILUTE_MAX 0.5)`
(`reliefDilute` in `toothGate.ts`, non-finite → 0), `relief ← relief * (1 −
dilute * m(x))` drawn through `drawRelief` under ZERO / ONE_MINUS_SRC_COLOR
(`reliefErode`) AFTER `brushWet` inside the same stamp rect (`touch(stampRect,
1.5)`) — one Cmd+Z restores both relief and paint; no new touch. `wetAmount`
is the amount handed to `brushWet` (Water tool `amp` / watercolor brush
`wet`); `m(x)` is the wet stamp's own footprint incl. `round` — `drawRelief` /
`reliefErode` carry a trailing `round: number = 0` arg forwarded to
`bindFootprint` (watercolor brush `b.wetRound` with the wet radius `dr * (1 +
0.12 * b.wetRound)`, Water tool `Math.max(b.wetRound, 0.3)` with `dr`). Gate:
the Water tool case + `brushGroupOf(b) === 'watercolor'`; the eight Medium
surface responses and Pen 1B (group `'acrylic'`) never dilute; dilute 0 draws
nothing (byte-identical). The layer path is not involved; replay/live parity
rides `eachDab`. Probe row 12 `water-dilute` (COLD paper between row 11 and
row 8). Full law and constants: `Skill("efx-paint-decal-relief")`.

**Pressure size serves the eight Medium surface responses (quick 261221-kwj; UAT approved 2026-12-21).**
The `Pressure size` px addition (`solidPressureRadius`, gate
`SURFACE_BRISTLE_RESPONSE_IDS`) applies to the eight Medium surface responses
and stacks on the preset `pressureSize` exponent taper — see
`Skill("efx-paint-solid-bristle")` `references/dynamic-size.md`; Pen 1B and
the Watercolor responses stay unchanged. Since quick 261221-lqu (direct-drag
revision) the Pressure size control lives in the Studio top-bar Brush size
control (blue thumb = Brush size, yellow thumb = Pressure size; the Render
tab's own Pressure size row was removed).

**Progressive Replace (quick 261220-owk, per-dab drive quick 261221-fte).**
The Medium-only `Replace` row lives in the Render tab's Brush & tip section
(`RightPanelLightTab.tsx`, first row after the Brush & tip header before Tip
blur — the Pressure size row moved to the top bar; canonical
`reliefReplace` 0..100, default 100 on the eight Medium preset bags, hidden in
the Watercolor context and for the Water/Lift tools, written through
`setAquarelleParam` / `commitAquarelleSelectionParam`). The top bar and
`AQUARELLE_PARAM_ROWS` carry no Replace row; the key stays in
`AQUARELLE_GLOBAL_KEYS`, the medium records, the per-stroke bag and Reset.
`toEngineParams` maps it to the engine ceiling λ (`reliefReplace` =
canonical/100 clamped 0..1) and every dab's erode level is
`replace = P.reliefReplace * s.replaceDrive` — the per-dab lightness drive
(quick 261221-fte), computed per sample in `processInput`:

- pen sample (`q.p >= 0`): `s.replaceDrive = 1 − clamp(q.p, 0, 1)` — the
  inverted pressure law: a light touch replaces, full pressure stacks;
- pressureless pointer (`q.p < 0`): the dedicated ~0.15 s speed EMA
  `s.replaceSpeed` (`REPLACE_SPEED_SMOOTHING = 1 / 0.15`, `sdt = max(q.t −
  s.t, 1) / 1000`, factor `1 − exp(−sdt·SMOOTHING)` in (0, 1), starting at 0
  so the landing dab is additive) fed to `speedDrive(speed) = clamp((speed −
  REPLACE_SPEED_LO) / (REPLACE_SPEED_HI − REPLACE_SPEED_LO), 0, 1)` with
  start anchors LO 1.0 / HI 4.0 doc-heights/s — slow additive, fast replaces.

The drive never reads `simPressure`, `sizePr` or `s.speed`; `HeldDab`
snapshots `replaceDrive`. The unified law is `c' = c·(1 − λ·a) +
a·reliefAmount`: the existing erode primitives (`bristleReliefErode` /
`reliefErode`, blend ZERO / ONE_MINUS_SRC_COLOR, amount = replace) run BEFORE
the deposit draw inside `if (reliefAmount > 0)`; replace = 0 skips the erode
draw entirely (byte-identical additive deposit). Layer path (per-texel
weight): `layerFilm` / `motionFilm` attachment 0 is RG — `.x` cover, `.y` the
replace-weight numerator `λ·cover`; `bristleCoverLayerFS` binds `uReplaceW`
(the per-dab level forwarded by `bristleLayerInk`) and writes
`o0 = vec4(target, uReplaceW * target, 0.0, a)` under the existing ONE /
ONE_MINUS_SRC_ALPHA blend; `strokeLayerMotionFilmFS` mirrors the lane through
`replaceB = mlbFieldY(uCoverR, uv)` (17-tap average on `.y`). The committed
weight is `layerReplaceW(uv) = clamp(lateralWeight(uEdgeFade) *
slbReplaceW(uCoverL, uv), 0, 1)` in `STROKE_LAYER_ALPHA` (16-tap
`slbReplaceW`, the slbCover kernel on `.y`); both `strokeLayerReliefFS` arms
and the live display's `reliefAt` (scalar `layerReplaceW`) read
`(1.0 − layerReplaceW)` — live = committed = re-render. The 261220-owk scalar
`uLayerReplace` uniform and its two Engine binds are retired. Undo rides the
dab's own touch; no new shader, target or sampler — the 16-texture-unit
display budget (11/15/12/16) is unchanged; probe scene `relief-replace-pair`
(pair rows + pen-pressure ramp + pointer-speed sweep). UAT APPROVED (artist)
2026-12-20 for the ceiling law; UAT APPROVED (artist) 2026-12-21 for the
261221-fte per-dab lightness drive, Render-tab Replace row, per-texel layer
weight and probe rows.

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

**Medium relief crest light (quick 270101-kz9).** ONE additive lift on the
surface display arm so the Medium surface relief reads on dark and
same-colour paint: `crestLift = solidAmp * max(studyShadeC - 1.0, 0.0) *
RELIEF_CREST_GAIN` (`RELIEF_CREST_GAIN = 4.0` in `bristles.ts` beside the
`SOLID_*` calibration constants — calibration start 2.0, probe-tuned along
the ladder 2.0 → 2.5 → 3.0 → 4.0, interpolated through `glslFloat`; no new
sampler, no new uniform). The surface arm declares `float crestLift = 0.0;`
beside `crestGlint` (after `nSurf`), computes it inside the `uFlat < 0.5 &&
solidW > 0.0` study block directly after `studyShadeC`, and applies it at
the transmittance on the surface permutations only, right after `lit +=
vec3(crestGlint);`: `if (crestLift > 0.0) lit = min(lit + vec3(crestLift *
solidW) * vec3(1.0, 0.98, 0.94), vec3(1.0));` (embedded at the top of the
existing `fondComp` surface template literal — the neutral fallback stays
the same `: '';`, so neutral displayFS / displayLayerFS bytes stay
identical, the ten `: '';` fragments and the sampler budget 11/15/12/16 are
unchanged). Safe by construction: exact zero at the flat field (studyShade
1 → studyShadeC 1 → max(…, 0) 0) and on the shadow side (studyShadeC < 1),
crest-only; scales through studyShadeC (Intensity, Shade lift), solidAmp
(Emboss), solidW (marker union weight) and the uFlat guard; bounded
`min(lit, vec3(1.0))`; the alpha law (`tMin`) is untouched; the mode-5
`reliefShade` export is NOT widened (`clamp(crestGlint, 0.0, 1.0)`
unchanged); the mode-4 surface neutral shortcut AND the surface arm's
paper-path `litLinear` shortcut gain `crestLift == 0.0` (review WR-01 — the
crest light always flows through `lit` / `fromSRGB(lit)`, never dropped by a
neutral shortcut at a coincident `shade == 1.0`; the neutral arm's
`litLinear` stays byte-identical — live = committed); no UI row — the
existing `Shade lift` row is the master; the
light follows Azimuth / Elevation. Probe scene `relief-crest` (six rows:
`darkCrestContrast`, `lightControl`, `flatNeutral`, `embossZero`,
`replayDigest`, `liveVsCommitted`; recalibrated bars `crestLiftMin` 0.03
and `crestMaxLiftMin` 0.3 — the measured dark-stroke meanPositiveLift
0.0371 / maxLift 0.3383 at gain 4.0 clear both; light-pigment
`clippedPainted` 0 on real paint with near-paper fringe texels — gate luma
>= `nearPaperLumaMin` 0.7 — excluded from the clip count).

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
| Emboss / sheen / light | `shaders.ts` (`displaySource` emboss block, `EMBOSS_GAIN`/`EMBOSS_SHADE_MAX`/`EMBOSS_SPEC_*`, `uSpecHalf`, `uDecalNormal`/`uDecalNormalOn`/`nShade`, mode 5, the Medium relief crest light — `crestLift` declaration / study compute / bounded additive apply inside `fondComp`), `bristles.ts` (`RELIEF_CREST_GAIN` 4.0), `Engine.ts` (`DEFAULT_LIGHT`, `setLight`/`getLight`, `RELIEF_BUMP`, the `drawDisplay` half-vector), `emboss.test.ts`, `decalNormal.test.ts` (decal normal + budget pin), `solidMarker.test.ts` + `lightResponse.test.ts` (crest law + mode-4 surface guard pins), probe scene `relief-crest` |
| Progressive Replace (`reliefReplace` ceiling / per-dab drive / per-texel layer weight) | `params.ts` (canonical key → ceiling = canonical/100 clamped 0..1, `reliefReplace` always returned), `mediums.ts`/`brushes.ts` (default 100 on the eight Medium preset bags, 0 for pen/watercolor), `Engine.ts` (`Params`/`DEFAULT_PARAMS`, `REPLACE_SPEED_SMOOTHING` `1 / 0.15`, `REPLACE_SPEED_LO` 1.0 / `REPLACE_SPEED_HI` 4.0, `speedDrive`, the per-sample `s.replaceSpeed` EMA + `s.replaceDrive` (pen `1 − clamp(q.p, 0, 1)`), `HeldDab.replaceDrive`, `const replace = P.reliefReplace * s.replaceDrive`, the pre-deposit erode pair `bristleReliefErode`/`reliefErode` inside `if (reliefAmount > 0)`, the `bristleReliefErode` layer branch to `layerRelief`, `bristleInk` → `bristleLayerInk(..., replace)` binding `uReplaceW`, `layerFilm`/`motionFilm` attachment 0 RG), `shaders.ts` (`bristleCoverLayerFS` `uniform float uReplaceW` + `o0 = vec4(target, uReplaceW * target, 0.0, a)`, `strokeLayerMotionFilmFS` `replaceB = mlbFieldY(uCoverR, uv)`, `slbReplaceW`, `mlbFieldY`, `layerReplaceW` in `STROKE_LAYER_ALPHA`, `strokeLayerReliefFS` `(1.0 - layerReplaceW(uv))`, `reliefAt` `(1.0 - layerReplaceW)`), `relief.test.ts`/`params.test.ts`/`mediums.test.ts`/`brushes.test.ts`/`shaders.test.ts`/`edgeBlur.test.ts`/`motionLayer.test.ts`, app `aquarelleRecordState.ts`/`aquarelleParamVisibility.ts`/`RightPanelLightTab.tsx` (the Medium-only Replace row in the Render tab's Brush & tip section; the top bar carries none), probe scene `relief-replace-pair` |
| Decal relief depth / normal / AO / fold / ghost preview | `Skill("efx-paint-decal-relief")` |
| Medium relief depth — grain burial + equalization (quick 261222-fhh) + thickness pressure taper (quick 261222-sdc) + pressure-thickness gain (quick 261225-gdd) | `toothGate.ts` (`MEDIUM_BURIAL_THICKNESS`, `burialThickFor`, `LEVEL_BASE`, `REPLACE_KEEP_BASE`, `levelRadiusPx`, `evalBase`, twins, `reliefTaper` + `RELIEF_TAPER_LOW` 0.28 / `RELIEF_TAPER_P_LO` 0.25 / `RELIEF_TAPER_P_HI` 0.60 / `RELIEF_TAPER_HIGH`, `thicknessGain` + `RELIEF_PRESSURE_DEFAULT` 0.5), `shaders.ts` (`TOOTH_LEVEL_GLSL`, `sampleOldMeanGLSL`, `visRelief` / `visColorFn` / `paintedWeight`, `SOLID_HEIGHT` under `uBurialOn` (`buryPress` / `buryGain` / `buryFromPress` through `uReliefPressure`, declared once in `SOLID_GATHER_UNIFORMS`, surface gather only), `strokeLayerReliefFS` `uLevelActive`, `bristleReliefUnifiedSource`, `uPaperFond` + `fondComp` + `neutralGate` (+ `crestLift == 0.0` on the surface arm, quick 270101-kz9)), `Engine.ts` (`reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both `reliefAmount` sites, `bindGather` `uReliefPressure` from `clamp(this.params.reliefPressure, 0, 1)`, `liveReliefEq`, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`, `unifiedFBO`, `burialOn`, `paperFondAligned` / `setPaperFondAligned` / `getPaperFondAligned`, `uPaperFond` bind), `adapter/engineAdapter.ts` (`paperFondAligned` option, `paperEmboss` option), paper emboss (261222-tgt: `uPaperEmboss` uniform + `solidSurfC` paper term + `paperCol` correction form, `setPaperEmboss` / `getPaperEmboss`, `|emb:` bake fingerprint), probe scene `tooth-burial` (v3 rows 1-12: row 8 `corrScreenPaperLuma` diagnostics, row 9 pressure sweep, row 10 `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) |
| Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab Relief row artist UAT revision 2026-12-23; ridge height revision 2 2026-12-23 — `RIDGE_GAIN` 128.0; ridge exemption quick 261225-gdd) | `toothGate.ts` (`RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY` 0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `RIDGE_PRESS_POW` 2, `RIDGE_BASE_SPLIT` 0.25, `tiltMagnitude`, `tiltAcross`, `ridgePress`, `ridgeBasePress`), `shaders.ts` (`RIDGE_GLSL` + `ridgeEdge` + `ridgePress`, `uReliefEdge`, `uEdgePress` (authored stroke pressure), `uTiltAcross`, `uRidgeAmount` (pre-gain `ridgeAmount`, the ridge exempt from the pressure gain), `edgeTerm = uRidgeAmount * uReliefEdge * RIDGE_GAIN * ridgePress(uEdgePress) * e` in `bristleReliefFS` + `bristleReliefUnifiedFS` + four surface permutations, `strokeLayerReliefFS`), `Engine.ts` (`Params.reliefEdge` default 0, `basePress = bristle ? ridgeBasePress(pr, P.reliefEdge) : reliefTaper(pr)`, `ridgeAmount` + `reliefPress = thicknessGain(P.reliefPressure, solidFilm ? 1 : basePress)`, the widened positive gate `reliefAmount > 0 || (bristle && ridgeAmount > 0)`, `dabTiltX` / `dabTiltY`, `s.tiltX` / `s.tiltY`, `bindGather` `uTiltAcross`, `uReliefEdge` + `uEdgePress = clamp(pr, 0, 1)` + `uRidgeAmount` binds — direct unified path, `bristleReliefPass(..., reliefEdge, edgePress, ridgeAmount)`, `bristleReliefErode` `uReliefEdge` 0 / `uEdgePress` 0 / `uRidgeAmount` 0), `params.ts` (`reliefEdge: clamp01(num(p.reliefEdge, d.reliefEdge) / 100)`), `mediums.ts` / `brushes.ts` (8 Medium surface presets `reliefEdge: 20`, Pen 1B 0), app `view/aquarelleRecordState.ts` + `view/aquarelleParamVisibility.ts` (`AQUARELLE_PARAM_ROWS` Edge thickness in the Relief group beside Emboss, `BRISTLE_MEDIA` — Paint tab only; `RightPanelLightTab.tsx` carries Replace alone), `edgeRidge.test.ts`, `pressureThickness.test.ts`, `harness.test.ts` (row 11) |
| Medium pressure-thickness gain (quick 261225-gdd) — `reliefPressure` 0..100 | `toothGate.ts` (`thicknessGain`, `RELIEF_PRESSURE_DEFAULT` 0.5), `shaders.ts` (`SOLID_HEIGHT` `buryPress` / `buryGain` / `buryFromPress` — the `thicknessGain` GLSL twin, `interiorMask` outside the gain; `uniform float uReliefPressure;` once in `SOLID_GATHER_UNIFORMS`, surface gather only; `uRidgeAmount` ridge exemption), `Engine.ts` (`Params.reliefPressure` default 0.5, `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at both `reliefAmount` sites, `bindGather` `gl.uniform1f(p.u.uReliefPressure!, clamp(this.params.reliefPressure, 0, 1))`), `params.ts` (`reliefPressure: clamp01(num(p.reliefPressure, d.reliefPressure) / 100)`, default 50), `mediums.ts` (`MediumParamKey` + watercolor derives 50 + acrylic 50), `brushes.ts` (8 Medium presets + Pen 1B `reliefPressure: 50`), app `view/aquarelleRecordState.ts` (`AQUARELLE_GLOBAL_KEYS`, `DEFAULT_AQUARELLE_PARAMS` 50, both bag-apply sites, snapshot/record + replay), `view/aquarelleParamVisibility.ts` (`Pressure thickness` row in the Relief group after Edge thickness, `BRISTLE_MEDIA`), `pressureThickness.test.ts`, `toothGate.test.ts`, `solidMarker.test.ts`, app `aquarelleParamVisibility.test.ts` / `AquarelleGlobalsPanel.test.ts` / `mediumSelection.test.ts` |
| Water dilution law (quick 261223-nih — the wet tools erode thickness on their wet footprint) | `toothGate.ts` (`RELIEF_DILUTE_GAIN` 0.25, `RELIEF_DILUTE_MAX` 0.5, `reliefDilute`), `brushes.ts` (`brushGroupOf(preset: Pick<BrushPreset, 'group'>)`), `Engine.ts` (brush case after `brushWet`: `if (wet > 0 && brushGroupOf(b) === 'watercolor') this.reliefErode(..., reliefDilute(wet), dryness, grainThr, b.wetRound)` on the wet radius `dr * (1 + 0.12 * b.wetRound)`; water case after `brushWet`: `const dilute = reliefDilute(amp); if (dilute > 0) this.reliefErode(..., dilute, dryness, grainThr, Math.max(b.wetRound, 0.3))`; `drawRelief` / `reliefErode` trailing `round: number = 0` forwarded to `bindFootprint`), tests `toothGate.test.ts`, `relief.test.ts`, `edgeRidge.test.ts` (`brushGroupOf`), `harness.test.ts` (row 12, capture order, dilute import pins, dilute constants block); probe row 12 `water-dilute` |

## Verification gates

- Emboss/sheen law: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/emboss.test.ts` — one CPU half-vector uniform, five relief
  taps reused, exact neutral identity (flat / intensity 0 / bump 0 / uFlat 1 /
  zero thickness), the fold before the clamp, alpha untouched, both display
  variants identical. Live rows approved 2026-11-28: crest sheen, thin films
  clean, live = committed, region pick hides it, intensity 0 = unlit look;
  the artist's `DEFAULT_LIGHT` 35/39/1 (the grain keeps its own baked light)
- Progressive Replace (quick 261220-owk, per-dab drive quick 261221-fte):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/relief.test.ts src/playground/shaders.test.ts
  src/playground/params.test.ts src/playground/mediums.test.ts
  src/playground/brushes.test.ts src/playground/edgeBlur.test.ts
  src/playground/motionLayer.test.ts` — canonical `reliefReplace` 0..100
  ceiling (default 100 on the eight Medium preset bags), λ = canonical/100,
  the per-dab drive pins (pen `1 − clamp(q.p, 0, 1)`, pressureless-pointer
  `speedDrive` on the dedicated ~0.15 s EMA against LO 1.0 / HI 4.0,
  `replace = P.reliefReplace * s.replaceDrive`, never `simPressure` /
  `sizePr` / `s.speed`), the erode strictly before the deposit inside `if
  (reliefAmount > 0)`, replace = 0 skips the erode draw, the RG Y-lane weight
  tokens (`uReplaceW`, `o0 = vec4(target, uReplaceW * target, 0.0, a)`,
  `replaceB = mlbFieldY(uCoverR, uv)`, `slbReplaceW`, `layerReplaceW`,
  `(1.0 - layerReplaceW(uv))`); app pins: `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleParamVisibility.test.ts
  src/components/physic-paint/view/PhysicsPaintTopBar.test.ts
  src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelPaperSingleHome.test.ts
  src/components/physic-paint/view/physicsPaintRightPanelModuleGate.test.ts
  src/stores/aquarelleBrushResponses.test.ts` — no top-bar / table Replace
  row; the Render-tab row (Medium context only, 0..100, first after the Brush &
  tip header before Tip blur — the Pressure size row moved to the top bar,
  quick 261221-lqu — canonical writer); probe gate: `node
  packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-replace-pair --scenario relief-replace-pair` (overlapping strokes at
  λ 0 / 50 / 100, lone twin rows, pair-0 > 1.5× lone-0, ratios at 50/100
  inside [0.85, 1.15], ordered peaks, row switch and replay digests equal,
  absent-key pair equals row 0, layer pair ordering + switch digest, the
  pen-pressure ramp (end peak / mean > start), the speed sweep 0.5 / 1 / 3 /
  5 doc-heights/s (0.5 and 1 byte-identical to their zero-ceiling twins, 3
  and 5 erode, 5 more than 3), the live/committed screen digests recorded as
  evidence only) plus neutral-identity run + `compare.mjs neutral-identity`
  PASS. Live UAT rows (artist-approved 2026-12-21): pen light → live; pen hard →
  live; pen ramp light → hard → light → live; mouse fast over a bump → live;
  mouse slow additive → live; mouse slow → fast ramp → live; Opacity < 100 +
  Edge blur > 0 open layer live = committed → live + committed + re-render;
  Shift+drag → live; old recorded stroke / undo-redo / re-render → re-render;
  UI (no top-bar Replace row, Render tab Replace 0..100 default 100 Medium
  only, Watercolor unchanged) → live; Emboss 0 Replace inert → live.
- Medium relief depth / relief grain leveling + thickness pressure taper
  (quick 261222-fhh, taper quick 261222-sdc, gain quick 261225-gdd):
  `pnpm --dir packages/efx-watercolor exec vitest run src/playground/toothGate.test.ts
  src/playground/pressureThickness.test.ts
  src/playground/relief.test.ts src/playground/solidMarker.test.ts
  src/playground/solidMotif.test.ts src/playground/scattering.test.ts
  src/playground/coverageLifecycle.test.ts
  src/playground/underlayPickup.test.ts` — MEDIUM_BURIAL_THICKNESS 8 ids,
  LEVEL_BASE 0.85 / REPLACE_KEEP_BASE 0.92, levelRadiusPx clamp, visRelief /
  visColorFn / paintedWeight / evalBase literals + TS twins, SOLID_HEIGHT
  burial under ONE `uBurialOn > 0.5` gate (`buryPress` / `buryGain` /
  `buryFromPress` through `uReliefPressure` — the gather burial ramp gain),
  Law 2 layer (`uLevelActive`,
  `liveReliefEq` unit 7) + direct path (`bristleReliefUnifiedFS`,
  `unifiedFBO`, `reliefStart` / `reliefRead` / `strokeFilm` / `strokeFilmRead`),
  `uReliefRead` never the relief draw target, `reliefTaper` numerics +
  `RELIEF_TAPER_*` constants, `thicknessGain` numerics + `RELIEF_PRESSURE_DEFAULT`,
  `reliefPress = thicknessGain(P.reliefPressure, solid ? 1 : basePress)` at
  both `reliefAmount` sites, `uPaperFond` + `fondComp` + `paperFondAligned`; probe
  gate `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  tooth-burial --scenario tooth-burial` (v3 rows 1-12: row 8
  `corrScreenPaperLuma` diagnostics, row 9 pressure taper sweep, row 10
  `emboss-paper-invariance`, row 11 `edge-ridge`, row 12 `water-dilute`) + `compare.mjs
  neutral-identity` PASS. Live UAT rows 1-13 approved 2026-12-22; the
  taper's 4 live UAT rows approved 2026-12-22 (light p <= 0.25 grain visible,
  ramp 25-60 %, p > 60 % grain gone, two stacked light strokes).
- Medium edge-thickness ridge (quick 261222-vo7; pressure split + Paint-tab
  Relief row artist UAT revision 2026-12-23; ridge exemption quick 261225-gdd):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/edgeRidge.test.ts src/playground/toothGate.test.ts
  src/playground/pressureThickness.test.ts` — the
  `RIDGE_GLSL` literals (`RIDGE_GAIN` 128.0, `RIDGE_WIDTH` 0.18, `TILT_ASYMMETRY`
  0.8, `TILT_THRESHOLD_DEG` 12, `TILT_MAG_REFERENCE` 60, `RIDGE_PRESS_POW` 2,
  `RIDGE_BASE_SPLIT` 0.25), `ridgeEdge`, `ridgePress`, `ridgeBasePress`,
  `uReliefEdge` / `uEdgePress` / `uTiltAcross` / `uRidgeAmount` / `edgeTerm`
  with `ridgePress(uEdgePress)` in both relief mains + the four surface
  permutations, the Engine bind sites (`uEdgePress = clamp(pr, 0, 1)` + `uRidgeAmount`
  = pre-gain `ridgeAmount` direct unified, `bristleReliefPass` forwarding
  both, `bristleReliefErode` 0) and tilt
  plumbing, `Params.reliefEdge` default 0, the params `/ 100` canonical
  mapping, the MediumParamKey + record defaults and the 8 Medium surface
  presets `reliefEdge: 20` vs Pen 1B 0; app pins
  `aquarelleParamVisibility.test.ts` + `AquarelleGlobalsPanel.test.ts` (Edge
  thickness in the Paint tab Relief group beside Emboss, acrylic paint context
  only, 0..100, Relief group order) +
  `physicsPaintRightPanelPaperSingleHome.test.ts` (the Render tab no longer
  carries Edge thickness — Replace alone); probe gate row 11 `edge-ridge`
  inside `--gate tooth-burial` (ladder 0 / 50 / 100 + interiorSplit base-split
  pins, pressure 0 vs 1, pressureSplit — l100 contrast p = 0.5 vs p = 1
  non-collapse, study tip masked-zero + ridge-rise, tilt symmetry / favored >
  opposite / monotone 20-40-60 / flip / arithmetic, replay digest, live =
  committed layer parity); live UAT rows approved 2026-12-23 (Edge thickness 0 = no rim,
  50 = visible lip along the contour, 100 = very high, light vs hard pressure
  with the ridge MORE pressure-sensitive than the base — contrast at p = 1 >=
  p = 0.5, pen tilted left vs right -> the leaning side's lip is higher and
  flips with the tilt direction; vertical pen/mouse -> symmetric,
  knife/imported tip -> the lip follows the jagged contour, undo, opacity /
  edge blur layer live = committed, Edge thickness row visible in the Paint tab
  Relief group beside Emboss for acrylic).
- Medium pressure-thickness gain (quick 261225-gdd):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/pressureThickness.test.ts src/playground/toothGate.test.ts
  src/playground/solidMarker.test.ts` — `thicknessGain` anchors (0 -> 0,
  25 -> 0.5 r, 50 -> r bit-exact, 75 -> 0.5 + 0.5 r, 100 -> 1 bit-exact,
  non-finite -> r), both `reliefAmount` sites wrapped, the `SOLID_HEIGHT`
  `buryPress` / `buryGain` / `buryFromPress` twin through the surface-only
  `uReliefPressure` (neutral / extended gathers byte-identical), `uRidgeAmount`
  at both relief mains + the binds (direct unified, `bristleReliefPass`,
  `bristleReliefErode` 0), the widened gate, `Params.reliefPressure` default
  0.5, params `/ 100` + 50 default, 8 presets `reliefPressure: 50` + Pen 1B;
  app pins `aquarelleParamVisibility.test.ts` + `AquarelleGlobalsPanel.test.ts`
  (Pressure thickness in the Paint tab Relief group after Edge thickness,
  acrylic only) + `mediumSelection.test.ts` (play-script snapshot 50 / 75,
  legacy mapped to engine 0.5).
- Water dilution law (quick 261223-nih; live UAT rows 1-8 approved 2026-12-23):
  `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/toothGate.test.ts src/playground/relief.test.ts
  src/playground/edgeRidge.test.ts` — `RELIEF_DILUTE_GAIN` 0.25,
  `RELIEF_DILUTE_MAX` 0.5, `reliefDilute` numerics, `brushGroupOf(preset)`
  accepts a `Pick<BrushPreset, 'group'>`, `drawRelief` / `reliefErode`
  trailing `round` arg default 0, the brush gate `brushGroupOf(b) ===
  'watercolor'` after `brushWet` with `b.wetRound`, the Water tool
  `Math.max(b.wetRound, 0.3)` after `brushWet`, the erode after `brushWet`
  inside the same touch rect (no new touch); probe gate row 12 `water-dilute`
  inside `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  tooth-burial --scenario tooth-burial` (Medium control digest = row 11
  ladder level-50 arm; watercolor-brush + Water-tool overlap mean T drop with
  outside T unchanged; water-amount monotone 20 -> 80 both tools; Water tool
  pressure monotone 0.4 -> 1.0; Pen 1B identity; replay digest equality) +
  `compare.mjs neutral-identity` PASS. Live UAT rows approved 2026-12-23:
  Edge thickness 20 default on the 8 Medium presets (Pen 1B 0); watercolor tool across a
  Medium stroke fades the emboss (interior + ridge) while the paint dilutes;
  Water tool same; Water row higher -> stronger dilution, lower -> weaker, a
  light pass leaves a visible remnant; Medium stroke alone unchanged; Cmd+Z
  restores relief + paint together; re-render / replay identical; Eraser
  (Lift) unchanged.
- Medium relief crest light (quick 270101-kz9):
  `node packages/efx-watercolor/probe/medium-engine/run.mjs --gate
  relief-crest --scenario relief-crest` + `compare.mjs relief-crest` PASS —
  six rows (darkCrestContrast, lightControl, flatNeutral, embossZero,
  replayDigest, liveVsCommitted; recalibrated bars `crestLiftMin` 0.03 +
  `crestMaxLiftMin` 0.3, `nearPaperLumaMin` 0.7 fringe exclusion) + the
  package pins `solidMarker.test.ts` + `lightResponse.test.ts` (crest law,
  mode-4 surface guard `crestLift == 0.0`, neutral forbidden token
  `crestLift`) + `compare.mjs neutral-identity` PASS.
- A probe scene for any touched shading path through the real engine, plus a
  live UAT row naming the exact surface (live / committed / re-render).
