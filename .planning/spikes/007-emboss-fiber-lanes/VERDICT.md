# VERDICT — Spike 007: emboss on Fiber lanes

**Date:** 2026-12-02
**Base commit:** `bca75ee07`
**Decision:** **DO NOT SHIP the coupling as the requested look.** The law is correct, safe
and deterministic, but it is visually inert: it changes the emboss by less than the visible
threshold. The competitor's "every bristle thread is a sculpted groove" needs a different
lever (see §7).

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
| **Moiré** | lane ratio field halfLag 2 (the lane period); no new periodic peak in the shade | none introduced |
| **Lane width vs the 1-texel tap** | lanes are 1.12 / 1.92 / 6.00 px at 64/256/1024 px (bristle count 256 cap); the central difference reads lane *edges*, not plateaus; the lane's optical amplitude is 5/255 high-pass vs a 28/255 global film shift | structural — the thread scale is a bristle-count/resolution property |
| **Emboss loss** | shade energy ×0.93 (64), ×0.92 (256), ×1.00 (1024) default; ×0.91/0.89/1.00 raking | small negative |
| **Sheen placement** | `specGate = smoothstep(0.05, 0.35, c)`; delivered relief peaks 0.0057 (1024 px) / 0.0476 (256 px, Emboss 5) / 0.0897 (scene) → sheen ~0 at the shipped band. Where it fires it is a thickness-gated **crest blob**, not a thread outline | the sheen does **not** ride the threads |
| **Relief at very large brushes** | 1024 px: relief peak collapses to 0.0057 (per-dab amount shrinks with brush size); the emboss is nearly absent before the fibers enter | pre-existing; the coupling cannot help |
| **Textured tips** | not exercised (`textureId` absent); a texture tip modulates coverage and can only add relief noise | to judge in UAT |
| **Cost** | two `hash21` calls per relief fragment, no new fetch/pass/target/draw; unmeasured by construction | negligible |

## 7. What the look actually needs (follow-up options for the artist)

The measurements point away from the lane coupling and toward the relief's amplitude and
scale. Options, in increasing scope:

1. **Fiber relief depth** — a recorded parameter (+ UI row) that raises the *thickness*
   when fibers are on, instead of redistributing it. The contrast arm gives the shape
   (`1 + gain·(lane − mean)`); a true depth boost would scale the mean above the shipped
   relief, which is the only lever on the lit energy within the relief law. Requires the
   artist's band decision and its own UAT.
2. **Sheen gate recalibration** — `EMBOSS_SPEC_DEPTH_LO/HI` (0.05/0.35) sit far above the
   delivered relief (0.005–0.09). Lowering them to the delivered scale would make the
   Blinn sheen fire on real impasto; it lights crests (a wet-gloss blob), not thread
   outlines — a look decision, not a simple fix.
3. **Emboss tap scale** — a 2–3 texel 5-tap for the relief gradient so 1–2 px lanes read as
   grooves rather than edges. This changes every emboss (silhouette edges too) and needs
   its own spike.
4. **A relief-only coarser lattice** — group bristles for the relief deposit so the grooves
   are wider than the film lane. This breaks "every drawn thread is a groove" (adjacent
   threads merge) and is a second law; highest visual potential, highest identity risk.
5. **Raise the Emboss UI band** — the row is 0..5 canonical (engine 0..0.05); the engine
   already accepts up to 100. A product decision; it strengthens the existing per-bristle
   emboss, not specifically the fibers.

The **open reference row**: the artist's 2026-11-30 competitor screenshot was not available
during this spike. Before any follow-up is scheduled, run the recreation side-by-side
against it (`results/scene-baseline.png` / `scene-candidate.png` are the engine's closest
own approximation) and confirm which of the five levers the competitor actually uses.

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
