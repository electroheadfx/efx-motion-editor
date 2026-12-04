---
spike: 010
doc: carrier-thickness-design
status: FOR APPROVAL — no code, no shader
date: 2026-12-04
---

# Per-arc thickness amount — one-page design (for approval)

**No shader is written until this is approved.** This scopes the only remaining
path after the stop condition recorded in `README.md` ("the G0 relief law cannot
be ported").

## 1. The quantity

`reliefAmount` is a **per-stamp scalar, not per-bristle** (`Engine.ts:4033`).
The raster currently consumes one value — the **last dab's** — because
`probeStrokeDeposit` is declared once (`Engine.ts:1097`), overwritten per dab
(`4157`) and never reset.

```
reservoir    = 0.25 + 0.75·exp(−s.travelled / ((1.5 + 3·P.water)·b.capacity))   :3999
conc         = 0.15 · exp(P.load·2.8) · reservoir · (0.4 + 0.6·pr) · b.load     :4005
norm         = clamp(sqrt(0.5 / b.tipMean), 0.7, 2.2)                          :4007
amount       = conc · min(b.spacing,1)/1.8 · norm · dwell / samplingScale()     :4010
reliefAmount = P.emboss · (linearRelief ? linearAmount : amount)
                        · RELIEF_GAIN · embossPress                            :4033
```

Only **two** factors vary along the arc: `reservoir` (via `s.travelled`) and
`pr` (recorded per point). Everything else is a stroke constant. `dwell` is
identically 1 on any bristle stroke (`Engine.ts:3763`). So the per-arc amount is
`reliefAmount(arc)` — one scalar per arc row.

## 2. Where it lives — new storage is required

| row | lanes | free? |
|---|---|---|
| `uHistState` | `(load, across, seed, valueJitter)` | none — `.w` feeds the carrier refill law |
| `uHistPaintA` | absorbance c0..c3 | none — `.a` is a real coefficient |
| `uHistPaintB` | c4..c6 + carried alpha | none — alpha is read by the raster |
| `uShape` | `(radiusScale, touchReach, loadRate, spare)` | **spare is taken** by the chunk `rowLevel` (`Engine.ts:4697-4700`); and `uShape` is `1 × BRISTLE_CAP` (`Engine.ts:1473`) — **not arc-indexed**, so it cannot hold a per-arc quantity at all |
| `bristleChunkId` | `(rowChunk, 0, 0, 1)` | 3 lanes free, but also `1 × 256` — not arc-indexed |

**Cheapest form: a `512 × 1` RGBA16F row = 4 KiB.** The quantity is per-arc, not
per-bristle, so the bristle axis is unnecessary. Zero blits — one CPU write per
recorded arc row plus one upload at raster time. A fourth full history texture
would instead cost **1.00 MiB** and **+56 / +112 blits**, and trips Ruling 2
condition 5 ("no further state storage without approval").

## 3. How it accumulates from the per-dab state

Per-dab law: `Σ_dab amount_dab · h_dab`, additive, `blendFunc(ONE, ONE)`, no
clamp on the sum (`Engine.ts:4352-4354`). Stroke space writes `uAmount · h`
**once** (`shaders.ts:4328`).

To match magnitude the amount must carry the dab-count factor
`N = 2.3·samplingScale/(b.spacing·√b.aspect)` ≈ **50.3** at the calibrated
setting. Two problems:

- **N is not derivable** from what the raster reads — it has `uHalfWidthPx` and
  `uCount` but not `b.spacing`, `b.aspect`, `samplingScale`, or the per-dab
  radius. `centerStepPx` is a floor, not the dab step.
- **`N × amount × h` is not faithful.** `h_dab` varies per dab: load depletes,
  `uPressure` is per dab, `inked` is thresholded in that dab's frame, the streak
  phase uses the dab's `uAlongPx`, plus `landed` and `chunkKeep`. The across
  coordinate is read in the **dab's** frame — which is the weld itself.

## 4. Replay determinism

Recorded: `P.emboss/load/water/size`, `brushId`, `pts[].p`, `pts[]` geometry;
`s.travelled` is derived; `dh` is a project constant. **All recorded → the
amount would replay byte-identically, with no RNG draw** — the standing
constraints (no new RNG draws; seeds scaled into `hash21`'s integer cell) hold
by construction.

Three inputs are **not** in any record and would break a shipped law:
`probeFibre.linearRelief` (probe flag, "no value is recorded"),
`arcStepPx` (= 8) and `centerStepPx` (= 2) — hardcoded probe constants that
decide which carrier state lands in which row and when the snapshot is taken.
Ruling 2 condition 2 asserts the 8 px interval is "part of the recorded data";
**nothing in the code puts it in a record.** A shipped law must add it.

Latent trap: `probeStrokeDeposit` is never reset, so a stale `relief`/`pr` from
an earlier dab or stroke can survive into the raster.

## 5. Self-overlap

**Unchanged by the amount.** The raster resolves each pixel to its single
nearest centerline point (`shaders.ts:4138-4146`) and `strokeSpaceRaster` is
one set of 5 draws (`Engine.ts:5339-5368`). The second pass over the same paper
is never evaluated. Fixing it needs a ribbon mesh (unavailable — `gl.ts` exposes
one geometry path) or an explicit multi-hit loop; the choice interacts with the
Stage 2 cost risk.

Two adjacent gaps: the **stroke-start dab pushes no centerline point**, and a
stroke longer than `512 × 8 = 4096 px` silently loses its tail from the history.

## 6. Live / committed parity

`reliefAmount` is computed **before any path branch**, from `P.*`, the brush,
`pr` and `s.travelled` — none differ between paths, so the amount itself would
be identical live and committed. The paths diverge only in the target
(`bristleReliefPass` → `layerRelief` vs `relief`, then `mergeStrokeLayer`
scales by `aEff`; `reliefScale ~0.9245`).

**But the stroke-space arm has no parity pair at all** — `strokeSpaceRaster`
returns early when `this.layerOpen` (`Engine.ts:5254-5255`). A per-arc amount
would inherit that gap; there is no live↔committed measurement for the raster
today.

## 7. Cost

Stroke-space arm measured at the calibrated setting: `draws 2345`, `texels
133,306,896`, `elapsedMs 119.8`, `arcHist {blits 168, bytes 3145728}`.

A `512 × 1` RGBA16F row adds **4 KiB** and **one CPU write per recorded arc
row** (56 at 512², 112 at 1024²) plus one upload — **no blits**. The arc history
is invisible to the probe's cost counters (raw `texStorage2D` outside
`g.target`), so a wall-clock arm is required before the final 1:1. The per-dab
vs raster delta is **not measured in this spike** — the `cost` gate runs only at
256/1024 and no 010 cost run exists.

## 8. Does it preserve the accepted G0 law? — **No.**

**Magnitude — yes.** The gap is ~74× (`relief.peak 0.0027` vs the G0 set's
~0.2). Reconstructing the chain gives `reliefAmount ≈ 0.0025` and
`0.0027/0.0025 ≈ 1.08`, so the raster's `h` already reaches ~1 at the peak and
the whole deficit is the missing accumulation factor. An amount can close it.

**Shape — no.** The raster's height is `clamp(heightSum,0,1) * inked`
(`shaders.ts:4249`); G0's is
`clamp(heightSum · uProbeHeightScale · 0.4, 0, 1) · (hsmooth ? 1 : inked) ·
taperMask` (`2483-2490`) with `heightSum` weighted by `chunkKeep` and
`max(shape.w, 0)`. An amount touches none of those.

**Law — no, and this is load-bearing.**

- G0 is additive **per dab**; stroke space is one product, one write. "Height ∝
  covering dabs" has no representation, and no amount can give it one.
- **"No clamp" is a property of the accumulation, not of the amount** — per-dab
  `h` is clamped, the sum is not. The raster clamps `heightSum`, so a per-texel
  ceiling of `amount_arc × 1` is structural.
- **Fusion r3 splits**: the within-evaluation additive sum over the ±2 row
  window survives in both paths (`1924,2023` vs `4173,4218`), so parallel
  strands still go separate→touch→fuse inside one evaluation. The **across-dab**
  additivity is absent.
- Baking `N` into the amount would make relief magnitude an explicit function
  of `samplingScale` and `amountScale` — encoding **how the stroke was sampled**,
  not how much paint it laid. G0's magnitude is invariant to `samplingScale`
  precisely because the two cancel *inside the accumulation*.

**This is a different law wearing G0's number.**

## Decision requested

Approve, amend, or reject. If approved, the implementation is one pass, one 1:1
render, one visual pick — and it must be recorded as a **new law**, not as a
port of G0. If rejected, relief stays paused and spike 010 closes on the stop
condition.
