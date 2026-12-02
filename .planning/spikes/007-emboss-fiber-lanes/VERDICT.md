# VERDICT — Spike 007: emboss on Fiber lanes

**Date:** 2026-12-02
**Base commit:** `bca75ee07`
**Decision:** **DO NOT SHIP the coupling as the requested look.** The law is correct, safe
and deterministic, but it is visually inert: it changes the emboss by less than the visible
threshold. The reference (measured below) then shows the gap is structural — the competitor
paints ~13 wide glossy ribbons per stroke; the engine paints 68–256 fine lanes with a
diffuse emboss. The competitor's "every bristle thread is a sculpted groove" needs a
different lever (see §7).

**Reference update (after the first verdict):** the artist's 2026-11-30 screenshot arrived
and is measured in §1a and `results/reference.json`; the recreation is in
`results/refscene-{baseline,candidate}.png` and `results/contact-sheet.html`. It confirms
the diagnosis: thread pitch ≈ 12 px vs the engine's 1–2 px, highlight luma range 221/255 vs
the engine emboss's p95 ≈ 9/255 (specular vs diffuse).

---

## 1. Q1 — Does relief × fiberLane read as embossed threads?

**At the relief field: yes. On screen: no.**

| Evidence | Result |
|---|---|
| Lane-scale correlation, film lane vs groove factor (coupled/shipped relief), high-passed, every core texel | **−0.54** (negative = thinner relief where the film's drawn lane is lighter) |
| Lane factor by film-lane decile (darkest → lightest) | 0.69, 0.64, 0.62, 0.62, **0.82, 0.86**, 0.56, 0.55, 0.54, 0.52 — the factor falls on the lighter (drawn) side; the 0.82–0.86 middle bins are near-invisible-lane texels (small display signature selects high factors) |
| Relief mean, 256 px / 1536² / Body 85 / Emboss 5 | shipped 0.01672 → coupled 0.00894 (−47 %) |
| Emboss's own lit term (shaded − flat), mean \|shade\| | shipped 2.515/255 → coupled 2.506/255 (**−0.4 %**) |
| Emboss texel energy (3-tap high-pass of the lit term) | shipped 0.336 → coupled 0.309 (**×0.919**) |
| Amplified display difference (×8) | near-black — the cable change is sub-1/255 per texel |
| Crops (`results/q1-*.png`, `results/q1-relief-fields.png`) | indistinguishable at 4× |

**Why it cannot win.** The shipped relief is already at its maximum per-bristle contrast:
the gather's coverage is a paper-thresholded, per-bristle binary field, so the relief is a
rich mottle of full-amplitude steps (`q1-relief-fields.png`, left panel). The fiber lane
is a factor in **[0, 1]**: multiplying by it can only *redistribute* the existing relief
budget — it can thin a ridge to a groove, never raise a ridge above the shipped thickness.
The emboss's 1-texel central difference therefore sees the same edge amplitude it always
saw; the lane's only visible effect is a small overall attenuation.

A second, independent loss: **turning Fibers on already costs the emboss 20–34 %** of its
visible energy even with the shipped law (texel energy 0.420 → 0.336, ×0.80; mean |shade|
3.831/255 at fibers 0 → 2.515 at fibers 70, ×0.66). The lit term scales the film's
transmittance and a lane lightens the film. The candidate does not recover that; it stays at
the fibers-on level.

### 1a. The reference (measured)

`reference/brush-emboss.png`, 923 × 421, measured by `probe/measure-reference.mjs`:

| Stroke | bbox | luma p5/p50/p95 | range | ribbons across | pitch |
|---|---|---|---|---|---|
| deep blue + yellow pickup | 684 × 161 | 31 / 69 / **252** | **221/255** | **~13** | **≈12 px** |
| magenta | 681 × 134 | 93 / 144 / 253 | 160/255 | ~13 (gloss inflates the raw count) | ≈4–12 px |

The competitor's highlights are **specular** — near-white on dark paint — with a continuous
bright crest on every ribbon. The engine, at the reference's own stroke scale (512², 168 px
brush, Body 85, Emboss 5), delivers 1.1 px lanes and an emboss p95 of ≈ 9/255. The gap:

| Dimension | Competitor | Engine | Gap |
|---|---|---|---|
| Thread pitch | ≈ 12 px (13 ribbons / 161 px) | 1.1–1.9 px (68–256 lanes) | **6–10×** |
| Highlight contrast | 221/255 (specular) | 9/255 p95, 33/255 max (diffuse) | **~20×** |
| Gloss | near-white crest | sheen gate at 0.05–0.35 vs relief 0.006–0.09 → off | absent |

**No coupling of the relief to the film's lane can close either gap**: the lane factor's
contrast range is [0,1] of an already-maximal thickness, and the specular term is gated far
above the delivered relief. The reference is a different brush *model* (few wide clumps with
a glossy impasto), not a missing emboss coupling on the same model.

## 2. The minimal law (if any coupling ships)

**Line arm only, automatic — no new uniform, no UI, no new fetch.** Same `g.nearest` the
gather already computed; the relief pass already calls the gather for coverage.

```glsl
// playground/shaders.ts — bristleReliefFS main()
// BEFORE
  float a = clamp(gatherBristle(vUv).coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  o0 = vec4(uAmount * a);
// AFTER
  Gathered g = gatherBristle(vUv);
  float a = clamp(g.coverage, 0.0, 1.0);
  if (a <= 1e-3) discard;
  // The film's continuous per-bristle lane; the cell and value arms stay
  // film-only (they are a 6-px pickup cell and a pigment level, not paint
  // depth). uFiberLine 0 leaves the multiply exactly 1.0.
  float lane = 1.0;
  if (uFiberLine > 0.0) {
    lane = 1.0 - uFiberLine * (1.0 - hash21(vec2(float(g.nearest), 91.0)));
  }
  o0 = vec4(uAmount * a * lane);
```

The exact probe variant (with the arm mask + gain/base) is in
`patches/shaders.diff` and `patches/Engine.diff`; the law above is the minimal hard-wired
form.

**Identity of the minimal law:** at `uFiberLine = 0` the gate is false and the expression
is the shipped `uAmount · a` — byte-identical (proven, §5). At `uFiberLine > 0` the lane
is in [0.3, 1.0] at the shipped UI ceiling (70).

## 3. Q2 — The minimal-arm rule

**Line only.** With the film at line 70 / cell 30 / value 0 (and value 20 for the third
run), 256 px, Body 85, Emboss 5:

| Arms | Relief peak | Relief acrossHP | Relief alongHP | Shade energy | mean \|shade\| |
|---|---|---|---|---|---|
| line only | **0.0311** | **0.0016** | **0.0014** | **0.314** | 2.510 |
| line + cells | 0.0263 | 0.0014 | 0.0012 | 0.309 | 2.508 |
| line + cells + value | 0.0259 | 0.0013 | 0.0012 | 0.304 | 2.364 |

Cells and value only thin the relief. The 6-px cell arm adds no along-stroke structure
beyond the coverage noise (alongHP 0.0014 → 0.0012), and the value arm is a flat-band
pigment level by definition — not a density, so it must not become a thickness. The rule:
**the relief follows the continuous per-bristle line lane; the cells and value arms remain
film-only.**

If the artist later wants the cell arm's along modulation sculpted too, that is a separate
decision with its own UAT — these measurements do not support it as a default.

## 4. Q3 — Parameterisation: automatic vs a separate Fiber-relief row

| Variant | Relief peak | Normalised range | Shade energy | mean \|shade\| |
|---|---|---|---|---|
| shipped (no coupling) | 0.0476 | 1.50 | 0.336 | 2.515 |
| automatic (lane × 1) | 0.0263 | 1.69 | 0.309 | 2.506 |
| contrast, base 0.55, gain 1 | 0.0462 | 1.57 | 0.336 | 2.517 |
| contrast, base 0.55, gain 2 | 0.0485 | 1.71 | 0.337 | 2.518 |
| contrast, base 0.55, gain 3 | 0.0519 | 1.88 | 0.338 | 2.519 |

The decoupled contrast arm **restores and slightly exceeds** the shipped relief amplitude
(peak 0.0519 vs 0.0476; normalised ridge/groove range 1.88 vs 1.50) — but the **visible**
shade energy stays 0.336–0.338 against the shipped 0.336 and the mean |shade| stays
2.52/255. It buys no visible lit threads.

**Recommendation: neither, for the competitor look.** A Fiber-relief row (extra UI,
extra recorded parameter, extra UAT surface) would not deliver what it promises. If a
coupling is scheduled at all, ship the **automatic line-only law** — it is honest, has no
UI cost, and is provably neutral — but do not present it as the look.

Above-band diagnostic (Emboss 20, four times the UI ceiling): the coupled shade energy is
0.686× the shipped and 0.48× the fibers-off control. No parameterisation of this coupling
adds lit energy; the ceiling is structural.

## 5. Identity, parity, determinism (Q5)

All 512², baseline vs candidate, paper seed pinned, same script:

| Case | Digest | Result |
|---|---|---|
| fibers 0, automatic arm | `e5ed3557` both | **byte-identical** |
| fibers 0, contrast arm (base .55, gain 3) | `e5ed3557` both | **byte-identical** (the explicit fiber gate is load-bearing) |
| emboss 0, fibers 70, coupled | `5f0ad053` both | **byte-identical** |
| watercolor (`round`), emboss 5, fibers 70 | `1b269174` both | **byte-identical** |
| law active: arms 0 vs arms 3 | `73c5e10f` vs `dce8fb60` | differs (the law runs) |
| determinism: arms 3 twice | `dce8fb60` twice | **identical** |

**Stroke-layer parity** (sheet path, edgeFade 0, vs layer merge, edgeFade 0.001): the
layer's relief is the sheet's × **0.9256**, which is exactly the Body-85 `cover_L`
(`aEff = lateralWeight(edgeFade) · cover_L`); the normalised lane structure is × **1.0000**
and the visible shade scales by the same 0.93–0.94. The merge applies the same weight to
thickness as to the film — the law survives the layer path. The live compositor's relief
read is the same expression (`uReliefS + layerAEff·uReliefL`), so live = committed by
construction; the pointer/bake lifecycle rows remain implementation gates (§8).

## 6. Q4 — Artifact risk list

Measured at 1536², 64/256/1024 px brushes, DEFAULT (130/38/1) and raking (130/15/1),
arms 0 vs 3 coupled:

| Risk | Measured | Severity |
|---|---|---|
| **Speckle at 1-texel lanes** | sign-flip rate 0.187→0.172 (64 px), 0.149→0.136 (256 px), 0.114→0.113 (1024 px) — *lower*, not higher | none introduced |
| **Moiré from the Fiber warp (artist-observed)** | isolation A–D on the reference scene: displacement on → film along-stroke energy **3.33**; off, same fibers → **2.07**; off + cells 0 → **1.74**; no fibers → 2.58 (paper). The perlin displacement (`uDisplaceAmp = BRISTLE_DISPLACE_AMP · fiberWarp`, gated by Pickup) warps the 1–2 px lattice; the wavy lanes compress/expand and interfere at display scale. Crops: `results/moire-{A,B,C,D}-strokes.png` | **pre-existing fiber law, not the coupling**; the `Fiber warp` row already lets the artist set it to 0 |
| **Lane width vs the 1-texel tap** | lanes are 1.12 / 1.92 / 6.00 px at 64/256/1024 px (bristle count 256 cap); the central difference reads lane *edges*, not plateaus; the lane's optical amplitude is 5/255 high-pass vs a 28/255 global film shift | structural — the thread scale is a bristle-count/resolution property |
| **Emboss loss** | shade energy ×0.93 (64), ×0.92 (256), ×1.00 (1024) default; ×0.91/0.89/1.00 raking | small negative |
| **Sheen placement** | `specGate = smoothstep(0.05, 0.35, c)`; delivered relief peaks 0.0057 (1024 px) / 0.0476 (256 px, Emboss 5) / 0.0897 (scene) → sheen ~0 at the shipped band. Where it fires it is a thickness-gated **crest blob**, not a thread outline | the sheen does **not** ride the threads |
| **Relief at very large brushes** | 1024 px: relief peak collapses to 0.0057 (per-dab amount shrinks with brush size); the emboss is nearly absent before the fibers enter | pre-existing; the coupling cannot help |
| **Textured tips** | not exercised (`textureId` absent); a texture tip modulates coverage and can only add relief noise | to judge in UAT |
| **Cost** | two `hash21` calls per relief fragment, no new fetch/pass/target/draw; unmeasured by construction | negligible |

## 7. What the look actually needs (follow-up options for the artist)

The reference settles the priority. The competitor is a **few-wide-clump brush with a glossy
impasto**: ~13 ribbons at ≈12 px pitch and a 221/255 near-white highlight. The engine's
Fibers are a **many-fine-lane model**: 68–256 lanes at 1–2 px with a diffuse emboss. The
relief coupling is a fine-lane law; applying it to the fine lanes cannot produce the
reference's wide, glossy ribbons. Options, in increasing scope:

1. **A coarser clump model (the primary lever).** Draw fewer, wider clumps (the reference's
   ~13 across, not 256), with the *same* clump index feeding the film lane and the relief.
   That closes the 6–10× thread-scale gap at its source. It changes the acrylic brush's
   character and is a medium/brush law with its own spike and UAT — the highest potential,
   highest identity risk.
2. **Sheen gate recalibration.** `EMBOSS_SPEC_DEPTH_LO/HI` (0.05/0.35) sit far above the
   delivered relief (0.005–0.09), so the Blinn sheen is off on every measured stroke. The
   reference's near-white crests are specular; lowering the gate to the delivered scale is
   the direct route to gloss. It lights crests (a wet-gloss blob), not thread outlines — a
   look decision, not a simple fix.
3. **Fiber relief depth.** A recorded parameter (+ UI row) that raises the *thickness* when
   fibers are on, instead of redistributing it. The contrast arm gives the shape
   (`1 + gain·(lane − mean)`); a true depth boost scales the mean above the shipped relief —
   the only lever on the lit energy within the relief law. Pairs with (1): wide clumps plus
   depth is the reference's ribbon profile.
4. **Emboss tap scale.** A 2–3 texel 5-tap for the relief gradient so 1–2 px lanes read as
   grooves rather than edges. Changes every emboss (silhouette edges too); its own spike.
5. **A relief-only coarser lattice.** Group bristles for the relief deposit so the grooves
   are wider than the film lane. This breaks "every drawn thread is a groove" (adjacent
   threads merge) and is a second law; a cheaper experiment than (1) but visually
   inconsistent with the fine film lanes.
6. **Raise the Emboss UI band.** The row is 0..5 canonical (engine 0..0.05); the engine
   already accepts up to 100. A product decision; it strengthens the existing per-bristle
   emboss, not specifically the fibers.

The **reference row is now closed and measured** (see §1a). The recreation in `results/`
matches the stroke scale and pigments but not the ribbon model; the side-by-side in
`results/contact-sheet.html` is the artefact to review before choosing between (1) and the
relief/sheen levers.

**The moiré is orthogonal and already controllable.** The wavy lanes the artist saw are the
shipped `fiberWarp` displacement warping the 1–2 px lattice (isolation A–D in §6). The
`Fiber warp` row exists and 0 removes it today; the shipped acrylic default is 85. A coarser
clump model (option 1) with a low warp would remove the moiré by construction. No engine
change is needed for that row — only a default/UX decision.

## 8. Proposed live UAT rows

**If the automatic line-only coupling is scheduled** (safety rows only — it is not the
look):

| # | Row | Expected |
|---|---|---|
| U1 | Acrylic, Fiber line 0, Emboss 5 → paint; compare with the current build | identical paint and emboss (byte-identical in the probe) |
| U2 | Acrylic, Emboss 0, Fiber line 70 → paint | identical (no relief pass) |
| U3 | Acrylic, Fiber line 70, Emboss 5, 256 px → paint a sweep; look at the impasto | no visible loss of body; the lane grooves are not expected to read |
| U4 | Same stroke with Fiber cells 30 / value 20 only | the film lanes show in colour; the relief does not follow them |
| U5 | Edge transparency on (stroke layer), live vs committed | live and committed emboss match |
| U6 | Watercolor medium, Emboss 5 | untouched |

**For the look follow-up (next spike/quick)**, the first row is the reference comparison;
the winning lever's rows are defined by that spike.

## 9. Scope compliance

- The main tree was never edited: the engine copy lives in `workbench/` (gitignored) and
  the patch is `patches/{shaders,Engine}.diff`.
- No fiber factor was reintroduced on `cover`/`coverage` — the relief-only law touches
  thickness, the film's coefficient scale is untouched.
- No watercolor change (byte-identical).
- No dev server; headless Chrome only; no push.
- No shipped change: this verdict proposes nothing implemented.
- The artist's reference and its measurement are part of the spike: the PNG lives in
  `reference/`, the numbers in `results/reference.json`, the parser in
  `probe/measure-reference.mjs` (macOS `sips` → BMP → pixels; it runs outside the browser
  harness because a `file://` PNG cannot be decoded before headless Chrome dumps the DOM).
  The recreation writes `results/refscene-{baseline,candidate}.png`; the review surface is
  `results/contact-sheet.html`.
