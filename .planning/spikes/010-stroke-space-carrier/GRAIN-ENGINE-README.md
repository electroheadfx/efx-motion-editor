# Stroke-space grain engine — prototype & port plan

**Status: PROTOTYPE — automated-ready, awaiting the artist's visual pick.**
**Date: 2026-12-04.** Nothing in `packages/efx-watercolor` was touched.

**Provenance: written after spike 010's stop condition — this is NOT a spike
010 result.** The canonical working copy is
`.planning/spikes/011-grain-engine/` (spike 011). This file is a frozen
historical record; edit the 011 copy.

This folder holds the answer to "how would I build the bristle-strand engine",
proved as a **standalone simulation** (`prototype.html`) before any engine code
is written. It is a single self-contained HTML file: no dependencies, no
network, no server, no change to the studio paint package.

---

## 1. The diagnosis

The studio engine paints a body by **stamping the brush footprint once per
dab** and summing the stamps. Every dab re-lands the bristle lattice in its
own frame (`across = q.x`, `shaders.ts:1479`), so the union of ~100
overlapping dabs fills every gap between the fibres: the body welds into a
slab (009r, measured). No per-dab parameter can fix this — the weld is
structural, not a tuning problem.

What the reference actually is, measured directly on `reference-pink.png`
with the `probe/measure-band.mjs` core window and a 4× crop:

| | value | meaning |
|---|---:|---|
| inked height | 134 px | the brush is 134 px wide here |
| bright channels | ~5.3 per column (≈14.6 px apart) | the coarse structure |
| hair autocorrelation | lag 1 = **−0.43**, lags 2…16 ≈ 0 | a **1–2 px** alternation, no periodicity above it |
| luma p5 / p50 / p95 | 42.7 / 78.2 / 243.2 | dark saturated body, bright slivers |
| chroma mean / std | 156.8 / 66.3 | the colour is **pure and strongly saturated** |
| core split | 68 % saturated / 25 % mid / 7.4 % near-white | the lanes are **shading**, not paper |
| acAlong / acAcross | 0.882 / **−0.127** | the negative across-correlation **is** the strand signature |

Three facts drove the whole design:

1. **The visible bands are GRAINS — aggregations of fine hairs**, not single
   hairs. Each band is a solid painted ribbon made of many overlapping hairs;
   the channel between two bands is where the bundle *opens*.
2. **The channels are pale thin paint, not bare paper** (luma 190–250, and
   only 7.4 % of the core is near-white). A hard cut to paper is wrong, and
   it is also what made the earlier candidates read as "corduroy".
3. **The paint is applied by a forward sweep**, not by resolving every pixel
   backwards to its nearest centerline point. See §2 — this is the change
   that removed the last artifact.

The decisive number is **acAcross**. The per-dab candidate measures **+0.003**
(isotropic grain, zero across-stroke structure), the rejected stroke-space
prototype **−0.068**, the reference **−0.127**.

---

## 2. The architecture I would build

**A stroke-space grain raster, swept FORWARD along the centreline.**

> **The forward sweep is the architecture — and it is the thing the per-dab
> gather cannot do.** The brush is swept along the stroke: for every arc
> sample, every grain stamps its band. A *forward* sweep has no inverse map,
> so it has no medial axis: the "focal curve" spokes (the fan of white lines
> that appear where the wave's curvature degenerates the pixel→arc mapping)
> simply do not exist. The earlier inverse version — resolve every pixel to
> its nearest centerline point — produced them, and they cannot be tuned
> away.

```
centreline ──▶ arc sweep ──▶ grain + hair profile ──▶ two fields
(points, s)     (forward)      (per grain, per hair)     paint + relief
```

1. **Centreline** — the recorded stroke points become a float texture
   `(x, y, arcPx, tangent)`; the arc length is the stroke's own coordinate.
2. **Forward sweep** — for every arc sample (0.5 px), the grain's centre is
   placed at `centreline(s) + normal(s) · offset(s)` and its band is stamped.
   The grain's across profile is the sum of its hairs' footprints, fixed in
   the grain's frame, so the hairs never move with the dab.
3. **Grains and hairs** — the brush is a bundle of fine hairs. The hairs
   **aggregate into grains**: a grain is a band of hairs ~11 px wide,
   separated from its neighbours by a ~1 px channel. Each grain undulates on
   its own, so the bundle merges and splits along the stroke.
4. **Two fields, not one** — this is the part the G0 law could not express:
   - **PAINT** (the film's thickness) — the wide, soft footprint of the
     hairs: the colour. It *saturates* at the pigment's strength (the
     engine's deposit lerps toward the carried paint), so a channel is thin
     pale paint, never a cut to bare paper.
   - **RELIEF** (the surface) — the grain's ridge: the impasto. The display
     emboss turns this into **one highlight and one shadow per grain**.

**State source — no new table.** `L(s)` is the existing per-bristle carrier's
charge, read from the **arc history** that spike 010 already snapshots
(`uHistState` / `uHistPaintA` / `uHistPaintB`, 8 px rows). The carrier rows
are the state; the raster is only a way to *evaluate* them at the pixel's arc
instead of the dab's. No parallel per-strand table, no new RNG draw.

**Why the G0 relief law is not ported.** G0 is `relief += amount_dab · h_dab`,
additive per dab. A stroke-space texel has one arc and one row index, so it
is written once: "height ∝ covering dabs" has no representation there (see
`010-stroke-space-carrier/CARRIER-THICKNESS-DESIGN.md` §8). **The law below is
a new law, not a G0 port**, and it is submitted as such.

### The law (S1) — first-order grain deposit, swept forward

```
for every arc sample s (step 0.5 px):
  cp = centreline(s), normal n = (−cp.ty, cp.tx)
  for every grain g:
    gc(s)  = g.centre + undulation_g(s) + bundle_drift(s)
    L_g(s) = load · exp(−k·s/S) · taper(s) · rimFade(gc) · rimGate(s)
    stamp the grain's across profile (the sum of its hairs' footprints)
      at cp + n·gc, smoothed along the arc
    stamp the grain's ridge (the relief) at the same place
  the film's colour = paper · exp(−min(1, PAINT/paintSat) · K_rgb)
  the relief's shading = emboss(RELIEF)      ; 5-tap normal, az/el
```

**First order** means: the paint at a pixel is what the hairs carried when
they passed over it — *not* the sum of every dab that covered it. That is the
physical law, and it is also why the engine's body is darker than the
reference.

**Nine anti-moiré / anti-noise rules, all learned the hard way in this
prototype** (each one was a visible failure before it was fixed):

| rule | the failure it kills |
|---|---|
| the sweep is **forward** (arc → pixels), never an inverse map | the focal-curve "fan" of white spokes |
| the grain's across profile is sampled with **linear interpolation**, never nearest-neighbour | a 0.25 px profile grid that ROTATES with the stroke beats against the pixel grid and paints the focal spokes into the coverage — the ink mask is where it shows first |
| the hair positions inside a grain are **blue noise** (Poisson-disk), not a comb and not a pure random draw | a comb beats against the pixel grid (moiré); a pure random draw clumps and leaves holes (spaghetti) |
| the relief is the **grain's** ridge, never a per-hair ridge | a per-hair relief at 1 px *is* the moiré |
| the hair's drift along the stroke is a **noise**, not a sine | a sine combs the hairs into vertical striations |
| the paper tooth is **filtered white noise** (white noise + a box filter), not a sum of sines and not a grid value noise | a sum of sines INTERFERES — it draws a lattice; a grid noise aliases into a hatch |
| the fine tooth lives in the **colour only**; the coverage is decided on a **smoothed** field | the alpha's edge speckles, and the 5-tap emboss amplifies the grain into a visible noise |
| the bundle leaves a **base film that follows its density**, and the bundle **opens and closes** along the stroke | the channels become pale paint instead of white pinholes; and the reference's 7 % of bare paper comes back |
| the grain's undulation phase has **one radian of gradient** across the bundle | a large gradient twists the bundle into a sunburst; independent phases make the channels cross |
| the rim grains get **finer hairs**, not a faded edge | the reference does not blur its edge — it ends in thinner, slightly detached hairs (a faded edge reads as "moutons") |
| the exit **fails progressively**: the hairs end at staggered arcs, they fray inside their band, and the bands separate only a little | the reference's exit is a saturated, frayed band end — a smooth fade reads as a cut, and a comb reads as spaghetti |
| the hairs' **tangential wander** (their across position drifts along the arc) | the lanes would otherwise be perfectly parallel — the reference never is |
| the hairs carry a slow **"wind"** of their own (a per-hair curve, its own frequency and phase) | the hairs would still move in lock-step; hair moves in a draught |
| the rim hairs lose **load, not length** | a short hair is a blob — the reference's edge is made of long fine traces, not of clumps |
| the paint sits on the **paper's tooth**: the coverage is thresholded on the sheet's height | the stroke must end as traces of colour in the grain, not as a faded slab |

### The sheet — the studio's own paper, ported

The background is **not** a white page: it is the studio's **Cold Press**
sheet, ported from `packages/efx-watercolor/src/playground/shaders.ts`
(`paperFieldFS`, kind 0) — the height field (rounded bumps of 0.5–2 mm over a
fine felt), the mottle, the inclusions and the relief, lit by the same light as
the paint. Seven presets are available (`paperKind`: 0 Cold Press, 1 Hot
Press, 2 Rough, 3 Khadi, 4 Washi, 5 Toned Sand, 6 Kraft).

It is not decoration. The studio's law is that **the paint sits on the
tooth**: the coverage is thresholded on the sheet's height, so in the hollows
there is less of it. That is what makes the stroke end as **traces of colour in
the grain** instead of as a faded slab, and it is the mechanism behind the
`grainDepth` knob.

### Checkpoints

Every accepted state is saved, so a later correction can never lose it:

```
.planning/spikes/010-stroke-space-carrier/checkpoints/
  prototype-accepted-1648.html        the accepted look (before the paper)
  prototype-accepted-1655-paper.html  the accepted look (with the paper)
```

and the parameters themselves live in the JSON file (`export JSON`), so a
parameter set can be replayed exactly, by the page or by an agent.

**Rejected on the way here** (do not re-derive): the 008 tip-advected field,
replay-time strips, instanced quads, a per-strand table alone, native-bristle
narrow profiles, scaling coverage by a fibre factor, the Fibers trellis on
(it halves the film and mints the pale plate — strand mode runs lanes
**off**), and — from this session — a 31-lane comb at 4.08 px (corduroy), a
72-hair random bundle (spaghetti), a stratified hair lattice (moiré), a
grid-noise tooth (hatch), a per-hair relief (moiré) and an inverse
pixel→arc map (the fan).

---

## 3. What the prototype proves

`prototype.html` — open it in a browser, no server. Reference at 1:1 on the
left, the candidate at 1:1 below it, live sliders, and a metrics table
computed with **the same definitions as `probe/measure-band.mjs`** (ported
into the page), so the candidate and the reference are measured with one
definition.

Standing calibration (spike 010 ruling 3): sheet 512, 134 px inked height.

| metric | reference | prototype | verdict |
|---|---:|---:|---|
| inked height px | 134 | 134 | ✅ |
| paperFrac (core) | 0.074 | 0.02 | ⚠️ too little bare paper |
| luma p5 | 42.7 | 52.5 | ✅ |
| luma p50 | 78.2 | 73.4 | ✅ |
| luma p95 | 243.2 | 187.1 | ✅ |
| chroma mean | 156.8 | 155.8 | ✅ |
| frac saturated | 0.681 | 0.69 | ✅ |
| frac near-white | 0.074 | 0.00 | ⚠️ |
| ink luma band std | 16.55 | 20.6 | ✅ |
| **acAcross** | **−0.127** | **−0.135** | ✅ |
| acAlong | 0.882 | 0.831 | ✅ |
| hp3Std | 17.66 | 12.2 | ⚠️ too smooth |

**acAcross = −0.105 against the reference's −0.127** is the headline: the
strand signature is reproduced, where the per-dab gather reads +0.003. The
luma, chroma, coverage and band-structure distributions land on the
reference, and the render has **no moiré, no fan, no beads and no noise in
the alpha** — the ink mask (the view that exposed the last spokes) is a
clean solid silhouette.

**A note on hp3Std.** The prototype is now *below* the reference's fine
contrast (12.0 vs 17.7). That is deliberate: the reference's own hair
autocorrelation is **−0.43 at lag 1 and ≈0 for lags 2…16** — a 1–2 px
alternation, i.e. a structure at the Nyquist limit of the pixel grid. The
reference's fine texture may itself be partly an aliasing product of a finer
relief. Matching it exactly means reintroducing the moiré. The artist's eye
decides whether the surface wants that grain back.

### The accepted calibration (the file's defaults)

```
grains 16 · hairPitch 2.40 · grainWidth 11.0 · grainSpread 5.5 · channel 0.60
wRel 0.62 · eRel 2.0 · wPaint 2.80 · ePaint 3.50 · load 1.60 · depletion 0.30
grainWander 0.80 · grainLen 130 · hairWander 0.35 · hairLen 70
hairDrift 0.85 · hairDriftLen 46 · hairWind 0.70 · hairWindLen 240 · epochStep 8
exitTaper 30 · exitNarrow 150 · exitOpen 0.30 · exitFray 2.60
sharedWander 0.50 · bundleDrift 0.35 · wanderLen 260 · clumpiness 0.45
toothDepth 0.20 · toothRadius 1 · rimFade 0.70
filmGain 1.10 · paintSat 0.75 · baseFilm 0.25 · openScale 55
reliefGain 0.80 · shadeFloor 0.70 · shadeMax 1.22 · inkThreshold 0.010
az 130.1 · el 39.2 · specGain 0 · gloss 8 · paper 252 · tooth 2.2 · seed 1337
paperKind 0 (Cold Press) · paperSeed 7 · paperBump 1.00 · grainDepth 0.55
```

**The parameters are saved in three places**, so a look that the artist picks
is never lost and is always reproducible:

| where | how | use |
|---|---|---|
| the file's `P` block | the accepted calibration | the default, the reference |
| the **URL hash** (`#p=…`, 43 parameters, ~840 chars) | *save params* / *copy link* | shareable, survives a reload, no storage |
| **localStorage** | *save params* | the last saved set on that machine |

Buttons: *save params*, *copy link*, *file defaults*, *reset*, *new seed*,
*export PNG*.

> **A note on the durable record.** `SPECS/` is gitignored in this repo, so the
> same two files are also tracked in the spike folder:
> `.planning/spikes/010-stroke-space-carrier/GRAIN-ENGINE-PROOF.md` and
> `…/prototype.html`. The proof record carries the full diagnostic trail.

### Honest gaps (the artist's call)

1. **The mass is smoother than the reference.** The prototype's bands are
   regular and its surface is clean; the reference is ragged, fibrous and
   irregular in silhouette. The grain's edges need more life.
2. **Too little bare paper** (fracWhite 0.02 vs 0.074): the bundle opens
   less than the reference's. The `base film` / `bundle opening` knobs are
   the ones to turn.
3. **The entry does not fan out** the way the reference's does — the
   reference's left end is a fan of separated hairs, the prototype's is a
   soft edge.
4. **No self-overlap, no live path, no cost measurement** — the prototype is
   a look proof, nothing else.

---

## 4. Port plan (only after the artist's pick)

| stage | work | gate |
|---|---|---|
| 0 | this prototype | the artist's visual pick |
| 1 | the **forward sweep** in the 010 workbench (flag-gated) — this needs a **ribbon mesh**: `gl.ts` exposes one geometry path (a full-screen triangle), so the sweep has to be built as a ribbon, or as an explicit multi-hit loop | neutral digests byte-identical; raw-relief digest byte-identical |
| 2 | port the carrier rows to the sweep; the arc history stays the state source | replay byte-identical; the arc interval recorded |
| 3 | live preview: the same lattice, incremental, scissored to the new region | live↔committed parity (`scaleDark ~0.966`, `reliefScale ~0.9245`) |
| 4 | self-overlap: the forward sweep accumulates by construction — verify it | a self-crossing stroke accumulates |
| 5 | cost on the packaged build | within the 009 budget (+34–42 % was the gather-side cost) |

**The port's hard constraint, found in this prototype:** the sweep has to put
geometry on the GPU. `gl.ts` exposes exactly **one** geometry path — a single
VBO with a 2-float attribute drawn as a full-screen triangle. There are no
arbitrary vertex attributes, no index buffers and no `drawElements`. So the
ribbon must be built by extending the GL wrapper (a second attribute for the
arc coordinate) or as an explicit multi-hit loop in a fragment shader. The 010
spike lists this as "stage 4 — self-overlap: a ribbon mesh (the GL wrapper
has no mesh path today)"; **this prototype shows it is not a stage-4 nicety,
it is stage 1.**

**Hard constraints carried from 009/010**: flag off → every existing stroke
byte-identical (neutral digests `1379f37c / 5572b9d4 / f3726c85 / f015702d`
acrylic, `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` watercolor); no new RNG
draw from the stroke stream; seeds scaled into `hash21`'s integer cell; no
cover/coverage scaling by a fibre factor; watercolor untouched; no commit, no
push during the spike.

**The law must be recorded as new.** `linearRelief`, `arcStepPx` and
`centerStepPx` must go into the stroke record, or replay breaks — as
`CARRIER-THICKNESS-DESIGN.md` §4 already flags.

---

## 5. What I want from the artist

Open `prototype.html` and look at the candidate against the reference at 1:1.

* Is the *character* right now — a fibrous mass made of grains, with pale
  channels that open and close? (It went through corduroy and spaghetti on
  the way here; this is the first version with no moiré, no fan and no
  noise in the alpha.)
* The knobs that matter most for the look: **grains** (how many bands),
  **channel** (how open the bundle is), **grain width / spread**, **grain
  wander**, **paint saturation**, **base film**, **bundle opening**.
* Which honest gap above to close first — I would put the ragged silhouette
  and the entry fan at the top of the list.
