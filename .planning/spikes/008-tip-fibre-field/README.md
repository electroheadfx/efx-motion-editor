---
spike: 008
idea: acrylic-fiber-relief
name: tip-fibre-field
type: standard
validates: "Given a textured acrylic tip in the bristle gather, when the tip's along axis is sampled at the pixel's stroke arc length (dab-invariant) instead of the dab frame, then the dab-period bead chain disappears, the along runs grow with the stretch L, the per-stroke seed re-patterns the network, and every untextured / watercolor / mode-off path stays byte-identical"
verdict: INVALIDATED
related: [007]
tags: [webgl2, acrylic, bristles, tip, texture, fibres, dab-space, arc-length, phase-64, v2.2.0, spike-008]
---

# Spike 008: Tip-Advected Fibre Field

**CLOSED (2026-12-03) — INVALIDATED for the fibre look. One transferable result handed
to a quick: stroke-anchored tip sampling removes the dab-period repetition.**
The artist rejected the fibre look and will explore the hairs separately (bristle-strand
engine deferred, proposed 009). No further tip variants, law tweaks or strand work in
this spike.

## What This Tested

Given the real generated tip (`reference/tip-random-dots.mask`, 450 dots, 9.6 % lit)
painted by the acrylic bristle brush, when the tip's **along** texture axis is sampled at
the pixel's **stroke arc length** (`uAlongPx − q.y·uHalfWidthPx`) instead of the dab
frame, then the dab-period bead chain disappears and the dots stretch into threads.

**Outcome.** The mechanism works: dots become continuous wavy lanes and no bead period
remains at any stretch. But the look is **not** fibre paint — the field is sparse at the
tip's duty, uniform, non-merging and matte, and it collapses at 1024 px. The fibre look
is invalidated. The anti-step law is the spike's one adopted result and is handed to a
quick (`VERDICT.md`).

## Research

No external library: the law is in-house GLSL. The research is (a) the shipped code
path, (b) the authoritative tip bytes and the artist's screenshots, (c) spike 007's
closed verdict.

**The shipped frame.** `tipMask` (`packages/efx-watercolor/src/playground/shaders.ts`
:1289–1302) samples the tip at `q = (dot(p, normal), dot(p, tangent)) / radius` relative
to the **dab centre** (`uPoint`), with a per-dab jitter keyed on `uPoint`. Every dab
re-prints the same stipple shifted by the dab spacing, and the film's union carries the
dab cadence.

**The axis convention.** For the bristle gather `uAxis = (−sin a, cos a)` is the stroke
**normal**, so `q.x` is *across* and `q.y = −(p·tangent)/radius` is *along*. The plain
`stampFS`/`reliefFS` path binds `uAxis = (cos a, sin a)` (the tangent), so its `q.x` is
along — the two paths map the tip's axes differently.

**The sign that matters.** For a pixel at arc length `A` covered by the dab at `d`,
`q.y·uHalfWidthPx = d − A`. The shipped `uAlongPx + q.y·hw` is therefore `2d − A`,
which *varies per covering dab*; the dab-invariant arc length is
`uAlongPx − q.y·hw = A`. The shipped fibre laws (`fiberLane`, the smear's along term)
use the `+` form. Both signs are compile-time variants (`tipalong=arc|shipped`) and were
measured: at L = 150 the `+` form stays fragmented (5 px row runs) while the `−` form
gives continuous lanes.

**The authoritative tip.** `reference/tip-random-dots.mask` — 512² R8 alpha, 262 144
bytes, `sha256 501d89cf…a33505`; measured 9.56 % of texels > 0.5 (mean 9.65 %). The
Studio storage twin is `tip-random-dots.webp` (`sha256 a4b8a1c8…`, lossless, RGB=255,
alpha=mask); `tip-random-dots.import.png` is the Studio-import twin for live testing.
The screenshot-derived mask (`artist-tip-derived.png`, 19 % lit) is a **labelled
control only** — it is a UI thumbnail with the docker's contrast, not the library bytes.

**Geometry at the probe size.** Canonical size 80 px = engine scale 1; a dab tap
confirms radius 0.09 sheet units = **hw ≈ 46 px**. A dot of tip-pixel diameter `d`
becomes a thread of width `d·2·hw/512 ≈ d·0.18` px and, stretched over L half-widths,
of length `d·L·hw/256` px. The quick uses L = 1 (one tip height per 2·hw): the motif is
continuous across dabs but the dots are not stretched into fibre lengths.

**Why the fibre look failed.** `tipMask` multiplies the gather coverage, so the tip's
white duty is the painted duty: at the reference's duty the stroke is sparse (painted
0.255, paper 0.622, median gap 30 px vs the reference's 2 px), and a denser tip saturates
into a flat band in Studio. The lanes are uniform (one dot = one lane, no per-strand
load/taper/merge) and matte (no strand-level sheen), and the fixed 512² tip magnifies at
1024 px (threads become 30–40 px ribbons; the emboss collapses). No tip parameterisation
changes the family. See `VERDICT.md` Finding A.

## How to Run

The probe is kept as the record; **do not run further gates for this spike**.

```bash
# neutrality: candidate(tipmode=dab) vs the main tree, byte for byte
node probe/run.mjs --gate neutral --tip random-dots --tipmode dab --sheet 1024 --sizePx 80

# Q1 — bead baseline vs the thread regime (warp 0: the dash/length control)
node probe/run.mjs --gate q1 --tip random-dots --sheet 1024 --sizePx 80 \
  --tipmode stroke --tipalong arc --tipwrap repeat --tipMult 0.15 \
  --tipL 150 --lValues 8,100,150,200,300 --zoom 1

# the warp grid, the size ladder, identity / parity / the non-bristle control
node probe/run.mjs --gate sweep ... --warpValues 0,0.10,0.20 \
  --warpAlongValues 1.1,2.8 --warpCellsValues 0.5,1,2
node probe/run.mjs --gate size ... --sizeValues 24,64,256,1024 --emboss 8 \
  --light default|raking
node probe/run.mjs --gate ids|parity|stamp ...
```

Flags are positional `--name value`; pass them explicitly (zsh does not word-split an
unquoted `$VARS`). Comma lists take `--lValues`, `--warpValues`, `--warpAlongValues`,
`--warpCellsValues`, `--sizeValues`; an empty list falls back to the default (an empty
string once parsed as L=0 and painted nothing). The driver forwards every flag the
shader reads (`warpCells`/`warpAlong` were missing until rev 2).

## What to Expect

- Every gate writes `results/<gate>-<variant>.json` plus one PNG per arm (white,
  `-cover`, and `-relief` when emboss > 0).
- `neutral`: eight runs, four baseline/candidate pairs, identical digests.
- `q1`: baseline `beadLag 47`; every fibre arm `beadLag null`; the L sheet shows dashes
  at L=8 and threads at L≥100.
- `size`: canonical 32…80 px is a flat band, so the 64 px arm is byte-identical to
  80 px; 24 px is the true small arm.

## Investigation Trail

1. **Tip authority.** A mask derived from the UI screenshot is a thumbnail with the
   docker's contrast (fixed black level 29, dashed selection ring inset out); it is not
   the library bytes. Rev 2 loads the real `.mask` and keeps the screenshot as the
   control.
2. **The dash regime.** L = 4…32 maps a 6–12 px dot to 5–40 px — the rejected "rows of
   short flat dashes". The along law is `(alongPx/hw)/L`, so the full tip height spans
   `2·L·hw` px; the real thread regime was L = 100…300 (150–600 px lanes at hw ≈ 46).
3. **The anti-step law.** Without L, `suv.y = alongPx/(2·hw) + phase` keeps the motif
   continuous across dabs and removes the bead period; this is the quick's deliverable.
4. **Empty comma lists.** `&lValues=` (present but empty) parsed as `[0]` →
   `max(L, 1e-3)` → one tip row → a blank stroke (paper 0.966). Fixed with `strList`
   falling back on empty.
5. **Silent flags.** The driver never forwarded `warpCells`/`warpAlong`; q1 silently ran
   the defaults while the sweep arms used the intended values, producing two digests for
   the "same" config. Fixed and re-run.
6. **The flat size band.** `sizeToEngineScale` returns 1 for 32…80 px, so "64 px" is the
   same render as 80 px; the true small arm is 24 px (scale 0.75).
7. **Compile-time variants.** `shaders.ts` reads `tipmode`, `tipalong`, `tipwrap`,
   `tipfilt` from the page URL **once at module load**; `tipmode=dab` compiles the
   shipped expressions verbatim and is the neutrality proof.
8. **GLSL declaration order.** The fibre law calls `perlinFbm`/`noise1`, which are
   declared after the shipped `tipMask` site; the law must move below them.
9. **The bounded seed.** A per-stroke *phase* is only meaningful with repeat; a raw seed
   offset pushed the across sample out of the inscribed disc (paper 0.966), and a
   full-width across phase swings density 0.13–0.30. Across is bounded to ±5 %, along is
   free.
10. **The bead metric alone is insufficient.** The shipped `+` sign also shows no dab
    period at large L, yet its runs stay 5 px. Lane length, not autocorrelation, is the
    continuity metric.
11. **The latch.** The bead period is best read on a **high-passed** along profile
    (12-px box mean removed); the raw profile is dominated by the stroke's body/caps.

## Results

See `VERDICT.md`. Finding A: the fibre look is INVALIDATED (duty, saturation,
uniform/non-merging/matte lanes, the 1024 collapse). Finding B: stroke-anchored tip
sampling removes the dab-period repetition and is handed to a quick as the anti-step law.

## Limitations

- The probe cannot prove the engine *calls* the law at the right lifecycle points (live
  pointer vs scripted stroke end, bake replay, the stroke layer's merge): those are the
  quick's gates.
- The law targets the bristle gather only; the plain `stampFS`/`reliefFS` path has no
  along uniform today and stays byte-identical.
- In the fibre probe `uTipRotation` was ignored and `uTipAspect` was not applied to the
  along axis; the quick must decide those semantics explicitly (UAT).
- Density is bounded by the tip's duty; this spike measured the gap, it did not close it.
