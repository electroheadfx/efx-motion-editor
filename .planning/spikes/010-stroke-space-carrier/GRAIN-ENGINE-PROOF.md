# GRAIN ENGINE — the proof record (handed to spike 011; not a spike 010 result)

**Date:** 2026-12-04
**Status:** the look is **automated-ready**; the artist's visual pick is the gate.
**This file is the durable record.** It was written after spike 010's stop
condition and is **not** a 010 result. `SPECS/` is gitignored and its
`bristle-strand-engine` folder is now a one-line pointer; the canonical
prototype and spec live in `.planning/spikes/011-grain-engine/`. The copies
here are frozen historical records:

- `prototype.html` — the stale 16:55 copy of the standalone prototype
  (self-contained, no dependency, no network, no server). It does **not** touch
  `packages/efx-watercolor`. The current copy is in
  `.planning/spikes/011-grain-engine/prototype.html`.
- `.planning/spikes/011-grain-engine/GRAIN-ENGINE-README.md` — the canonical
  spec copy.

---

## 1. What this is

A **prototype of a stroke-space grain engine** for acrylic paint: a standalone
simulation of the strand body the studio paint engine does not have yet. It
renders the artist's reference — a bundle of hairs gathered into grains, with
sculpted relief, per-thread shading, load-driven dropout and frayed ends.

It is **not** an engine patch. Nothing in the main tree was changed
(`packages/efx-watercolor` and `app` are untouched; the spike's workbench is
untouched). The prototype exists so the *look* and the *law* are proved before
any shader is written.

## 2. The diagnosis (why the engine cannot do this today)

The engine paints a body by **stamping the brush footprint once per dab** and
summing the stamps. Every dab re-lands the bristle lattice in its own frame
(`across = q.x`, `shaders.ts:1479`), so the union of ~100 overlapping dabs
fills every gap between the fibres: the body welds into a slab (009r,
measured). No per-dab parameter can fix this — the weld is structural.

Measured on `reference-pink.png` (the `probe/measure-band.mjs` core window,
plus a 4× crop):

| | value | meaning |
|---|---:|---|
| inked height | 134 px | the brush is 134 px wide here |
| bright channels | ~5.3 per column (≈14.6 px apart) | the coarse structure |
| hair autocorrelation | lag 1 = **−0.43**, lags 2…16 ≈ 0 | a **1–2 px** alternation, nothing above it |
| luma p5 / p50 / p95 | 42.7 / 78.2 / 243.2 | dark saturated body, bright slivers |
| chroma mean / std | 156.8 / 66.3 | the colour is pure and strongly saturated |
| core split | 68 % saturated / 25 % mid / 7.4 % near-white | the lanes are **shading**, not paper |
| acAlong / acAcross | 0.882 / **−0.127** | the negative across-correlation **is** the strand signature |

**acAcross is the gate.** The per-dab candidate reads **+0.003** (isotropic
grain, zero across-stroke structure); the rejected stroke-space prototype read
**−0.068**; the reference reads **−0.127**. A negative across-correlation is a
*periodic strand structure* — and no per-dab parameter reaches it.

Three facts drove the design:

1. **The visible bands are GRAINS — aggregations of fine hairs**, not single
   hairs. A grain is a solid painted ribbon; the channel between two grains is
   where the bundle *opens*.
2. **The channels are pale thin paint, not bare paper** (luma 190–250; only
   7.4 % of the core is near-white). A hard cut to paper is wrong, and it is
   what made the earlier candidates read as "corduroy".
3. **The paint is applied by a forward sweep** (arc → pixels), not by resolving
   every pixel backwards to its nearest centerline point.

## 3. The law (S1) — first-order grain deposit, swept forward

```
for every arc sample s (step 0.5 px):
  cp = centreline(s), normal n = (−cp.ty, cp.tx)
  for every grain g:
    gc(s)  = g.centre + undulation_g(s) + bundle_drift(s)
    L_g(s) = load · exp(−k·s/S) · taper(s) · rimFade(gc) · rimGate(s)
    stamp the grain's across profile (the sum of its hairs' footprints)
      at cp + n·gc, smoothed along the arc
    stamp the grain's ridge (the relief) at the same place
  PAINT  += baseFilm · blur(PAINT, 4) · openness(x)   ; the bundle's base film
  PAINT  *= 1 + toothDepth · tooth(x, y)              ; the paper's tooth
  RELIEF *= 1 + 0.5·toothDepth · toothCoarse(x, y)
  film  = paper · exp(−min(1, PAINT/paintSat) · K_rgb)   ; Beer-Lambert
  shade = emboss(RELIEF)                                 ; 5-tap normal, az/el
  out   = film · shade                                   ; no specular
```

**Two fields, not one.** PAINT is the film's thickness (the colour); RELIEF is
the surface (the impasto). This is what the G0 law could not express, and it
is what reproduces the reference: the lanes are *shading over a 99 %-inked
mid-body*, not thin film between unpainted lanes. A single field can only
produce thin-film valleys — which is why every earlier candidate was
simultaneously too dark and too pale in the wrong places.

**First order** means: the paint at a pixel is what the hairs carried when
they passed over it — *not* the sum of every dab that covered it. That is the
physical law, and it is also why the engine's body is darker than the
reference (luma 83 vs 78 core).

**This is a NEW law, not a G0 port.** G0 is `relief += amount_dab · h_dab`,
additive per dab; a stroke-space texel has one arc and one row index, so it is
written once and "height ∝ covering dabs" has no representation there
(`CARRIER-THICKNESS-DESIGN.md` §8).

**State source — no new table.** `L(s)` is the existing per-bristle carrier's
charge, read from the arc history spike 010 already snapshots
(`uHistState` / `uHistPaintA` / `uHistPaintB`, 8 px rows). The carrier rows are
the state; the raster only evaluates them at the pixel's arc.

## 4. Nine anti-moiré / anti-noise rules (each one a visible failure first)

| rule | the failure it kills |
|---|---|
| the sweep is **forward** (arc → pixels), never an inverse map | the focal-curve "fan" of white spokes |
| the grain's across profile is sampled with **linear interpolation**, never nearest-neighbour | a 0.25 px profile grid that ROTATES with the stroke beats against the pixel grid and paints the focal spokes into the coverage — the **ink mask** shows it first |
| the hair positions inside a grain are **blue noise** (Poisson-disk) | a comb beats against the pixel grid (moiré); a pure random draw clumps and leaves holes (spaghetti) |
| the relief is the **grain's** ridge, never a per-hair ridge | a per-hair relief at 1 px *is* the moiré |
| the hair's drift along the stroke is a **noise**, not a sine | a sine combs the hairs into vertical striations |
| the paper tooth is **filtered white noise** (white noise + a binomial kernel) | a sum of sines INTERFERES — it draws a lattice; a grid value noise aliases into a hatch; a square box filter leaves visible BLOCKS |
| the fine tooth lives in the **colour only**; the coverage is decided on a **smoothed** field | the alpha's edge speckles, and the 5-tap emboss amplifies the grain into a visible noise |
| the bundle leaves a **base film that follows its density**, and it **opens and closes** along the stroke | the channels become pale paint instead of white pinholes; and the reference's 7 % of bare paper comes back |
| the grain's undulation phase has **one radian of gradient** across the bundle | a large gradient twists the bundle into a sunburst; independent phases make the channels cross |
| the rim grains get **finer hairs**, not a faded edge | the reference does not blur its edge — it ends in thinner, slightly detached hairs (a faded edge reads as "moutons") |
| the exit **fails progressively**: the hairs end at staggered arcs, they fray inside their band, and the bands separate only a little | the reference's exit is a saturated, frayed band end — a smooth fade reads as a cut, and a comb reads as spaghetti |
| the hairs' **tangential wander** (their across position drifts along the arc) | the lanes would otherwise be perfectly parallel — the reference never is |
| the hairs carry a slow **"wind"** of their own (a per-hair curve, its own frequency and phase) | the hairs would still move in lock-step; hair moves in a draught |
| the rim hairs lose **load, not length** | a short hair is a blob — the reference's edge is made of long fine traces, not of clumps |
| the paint sits on the **paper's tooth**: the coverage is thresholded on the sheet's height | the stroke must end as traces of colour in the grain, not as a faded slab |

**The specular** is **off** (`specGain 0`, the accepted G0 law). The
reference has almost none; a lobe exponent of 8 keeps any residual sheen
diffuse instead of a hot line.

## 5. The results (one definition, two inputs — `probe/measure-band.mjs`)

Calibration: sheet 512, 134 px inked height, `load 50 / dry 50`-style
depletion.

| metric | reference | prototype | |
|---|---:|---:|---|
| inked height px | 134 | 134 | ✅ |
| luma p5 / p50 / p95 | 42.7 / 78.2 / 243.2 | 52.7 / 83.3 / 196.6 | ✅ |
| chroma mean | 156.8 | 152.3 | ✅ |
| frac saturated | 0.681 | 0.66 | ✅ |
| frac near-white | 0.074 | 0.02 | ⚠️ |
| ink luma band std | 16.55 | 19.4 | ✅ |
| **acAcross** | **−0.127** | **−0.106** | ✅ |
| acAlong | 0.882 | 0.838 | ✅ |
| hp3Std | 17.66 | 11.9 | ⚠️ too smooth |

**hp3Std is deliberately below the reference.** The reference's own hair
autocorrelation is −0.43 at lag 1 and ≈0 for lags 2…16 — a 1–2 px alternation,
i.e. a structure *at the Nyquist limit*. The reference's fine texture may
itself be partly an aliasing product of a finer relief; matching it exactly
means reintroducing the moiré. The artist's eye decides.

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

**The parameters are saved in four places**, so a look that the artist
picks is never lost and is always reproducible:

| where | how | use |
|---|---|---|
| the file's `P` block | — | the accepted calibration (the default) |
| the **URL hash** (`#p=…`, 49 parameters) | *save params* / *copy link* | shareable, survives a reload, no storage |
| **localStorage** | *save params* | the last saved set on that machine |
| a **JSON file** | *export JSON* / *load JSON* | the portable artifact: a plain JSON file with every parameter named, its version and its save date. Hand it over and it can be replayed exactly — by the page, or by an agent. |

Buttons: *save params*, *copy link*, *export JSON*, *load JSON*,
*file defaults*, *reset*, *new seed*, *export PNG*.

The JSON format:

```json
{
  "kind": "grain-engine-params",
  "version": 1,
  "saved": "2026-12-04T15:30:00.000Z",
  "note": "stroke-space grain engine — law S1 — prototype parameters",
  "params": { "seed": 1337, "grains": 16, "pitch": 4.08, "...": "..." }
}
```

## 6. What is still open (the artist's call)

1. **The mass is smoother than the reference.** The prototype's bands are
   regular and its surface is clean; the reference is ragged, fibrous and
   irregular in silhouette. The grain's edges need more life.
2. **Too little bare paper** (fracWhite 0.02 vs 0.074): the bundle opens less
   than the reference's. `base film` / `bundle opening` are the knobs.
3. **The entry does not fan out** the way the reference's does — the
   reference's left end is a fan of separated hairs, the prototype's is a soft
   edge.
4. **The lane scale was tried and rejected by the artist**: a 31-lane comb at
   4.3 px reads as corduroy. The accepted form is the wide grain (11 px) with
   the hairs aggregated inside it.
5. **No self-overlap, no live path, no cost measurement** — the prototype is a
   look proof, nothing else.

## 7. The port plan (only after the artist's pick)

| stage | work | gate |
|---|---|---|
| 0 | this prototype | the artist's visual pick |
| 1 | the **forward sweep** in the 010 workbench (flag-gated) — it needs a **ribbon mesh**: `gl.ts` exposes one geometry path (a full-screen triangle, a 2-float attribute, no index buffers, no `drawElements`), so the ribbon must be built by extending the GL wrapper, or as an explicit multi-hit loop | neutral digests byte-identical; raw-relief digest byte-identical |
| 2 | port the carrier rows to the sweep; the arc history stays the state source | replay byte-identical; the arc interval recorded |
| 3 | live preview: the same lattice, incremental, scissored to the new region | live↔committed parity (`scaleDark ~0.966`, `reliefScale ~0.9245`) |
| 4 | self-overlap: the forward sweep accumulates by construction — verify it | a self-crossing stroke accumulates |
| 5 | cost on the packaged build | within the 009 budget (+34–42 % was the gather-side cost) |

**The hard constraint, found by the prototype:** the sweep has to put geometry
on the GPU, and `gl.ts` exposes exactly one geometry path. The 010 spike lists
this as "stage 4 — self-overlap: a ribbon mesh (the GL wrapper has no mesh path
today)"; **the prototype shows it is stage 1, not a stage-4 nicety.**

**Hard constraints carried from 009/010**: flag off → every existing stroke
byte-identical (neutral digests `1379f37c / 5572b9d4 / f3726c85 / f015702d`
acrylic, `acd8c77f / 00c17168 / 9fc6aa60 / 7f317f48` watercolor); no new RNG
draw from the stroke stream; seeds scaled into `hash21`'s integer cell; no
cover/coverage scaling by a fibre factor; watercolor untouched; no commit, no
push during the spike.

**The law must be recorded as new.** `linearRelief`, `arcStepPx` and
`centerStepPx` must go into the stroke record, or replay breaks — as
`CARRIER-THICKNESS-DESIGN.md` §4 already flags.

## 8. The rejected roads (do not re-derive)

From 009/010: the 008 tip-advected fibre field; replay-time strips / K-strokes;
instanced quads; a per-strand table alone; native-bristle narrow profiles as a
shortcut; scaling coverage by a fibre factor; the Fibers trellis on (it halves
the film and mints the pale plate — strand mode runs lanes **off**).

From this prototype: a 31-lane comb at 4.08 px (corduroy); a 72-hair random
bundle (spaghetti); a stratified hair lattice (moiré); a grid-noise tooth
(hatch); a per-hair relief (moiré); an inverse pixel→arc map (the focal fan);
a nearest-neighbour profile lookup (the spokes in the coverage); a square box
tooth filter (blocks); a per-grain end arc (a sunburst fan); a per-grain
independent undulation phase (crossing channels).

## 9. How to run the prototype

```bash
# no server, no dependency: just open it
open .planning/spikes/011-grain-engine/prototype.html
```

The reference is loaded from
`.planning/spikes/009-bristle-strand-engine/reference/reference-pink.png` by
relative path (and can be dropped onto the page if the path is broken). The
metrics table is computed with the ported `measure-band.mjs` definitions, so
the candidate and the reference are measured with one definition.
