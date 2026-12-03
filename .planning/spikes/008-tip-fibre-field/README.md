---
spike: 008
idea: acrylic-fiber-relief
name: tip-fibre-field
type: standard
validates: "Given the artist's real generated stipple tip in the acrylic bristle gather, when the tip's along axis is sampled at the pixel's stroke arc length (dab-invariant) instead of the dab frame, then the dab-period bead chain disappears, the along runs grow with the stretch L, the per-stroke seed re-patterns the network, and every untextured / watercolor / mode-off path stays byte-identical"
verdict: VALIDATED
related: [007]
tags: [webgl2, acrylic, bristles, tip, texture, fibres, dab-space, phase-64, v2.2.0, spike-008]
---

# Spike 008: Tip-Advected Fibre Field

**Revision 2 (2026-12-03).** Rev 1 used a mask derived from a UI screenshot and an
L = 4…32 sweep. Both are rejected; the authoritative tip is
`reference/tip-random-dots.mask` and the thread regime is L = 100…300 with a coherent
across-warp. See `VERDICT.md` rev 2.

## What This Validates

Given the real generated tip (450 seeded dots, 9.6 % lit) painted by the acrylic
bristle brush, when the tip's **along** texture axis is sampled at the pixel's
**stroke arc length** — `uAlongPx − q.y·uHalfWidthPx`, dab-invariant — instead of the
dab frame, then:

1. the dab-period bead chain disappears (along autocorrelation peak at the dab
   spacing 47 px, r 0.865 → no peak);
2. the dots become continuous threads whose length scales with L (lane median 254 px
   at L = 150 vs 6 px dots; L = 8 is the rejected dash regime);
3. the shipped `+` sign stays fragmented at the same L (row ink runs 5 px) — the sign
   is the law;
4. a per-stroke seeded wave makes coherent wavy lanes (swing 12.4 px p10-p90), and the
   per-stroke seed re-patterns the network;
5. every untextured bristle stroke, watercolor stroke and `tipmode=dab` build stays
   byte-identical to the main tree, and the plain textured stamp path is untouched.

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
`uAlongPx − q.y·hw = A`. Both signs are compile-time variants (`tipalong=arc|shipped`)
and were measured.

**The authoritative tip.** `reference/tip-random-dots.mask` — 512² R8 alpha, 262 144
bytes, `sha256 501d89cf…a33505`; measured 9.56 % of texels > 0.5 (mean 9.65 %). The
Studio storage twin is `tip-random-dots.webp` (`sha256 a4b8a1c8…`, lossless, RGB=255,
alpha=mask); `tip-random-dots.import.png` is the Studio-import twin for live testing.
The screenshot-derived mask (`artist-tip-derived.png`, 19 % lit) is a **labelled
control only** — it is a UI thumbnail with the docker's contrast, not the library bytes.

**Geometry at the probe size.** Canonical size 80 px = engine scale 1; a dab tap
confirms radius 0.09 sheet units = **hw ≈ 46 px**. A dot of tip-pixel diameter `d`
becomes a thread of width `d·2·hw/512 ≈ d·0.18` px and, stretched over L half-widths,
of length `d·L·hw/256` px. At L = 150: 2.4–10 px dots → 0.43–1.8 px wide, 162–648 px
long; 15–24 px blobs → 2.7–4.3 px wide, up to ~1000 px long.

**The wave.** `across += wave · perlinFbm(vec2(across·0.5, (alongPx/hw)·1.1))` in
radius units. Cells 0.5 keeps neighbouring lanes in phase (coherent ribbons); along 1.1
sets one base fbm cycle per ~0.9 hw. Warp 0.2 gives a measured 12.4 px p10-p90 swing
(0.27 hw) against the reference's 26.8 px on hw 80 (0.33 hw).

**Why duty is the remaining gap.** `tipMask` multiplies the gather coverage, so the
tip's white duty *is* the painted duty. The reference measures ink 15 px / gap 2 px
(blue) and 6/1 (pink), paper 0.027/0.073; this 9.6 % tip paints 25.5 % of rows with
30 px gaps and paper 0.622. The threads are the right length and roughly the right
width; the stroke is ~4× emptier. The fix is a strand-shaped tip, not a multiplier.

## How to Run

```bash
# neutrality: candidate(tipmode=dab) vs the main tree, byte for byte
node probe/run.mjs --gate neutral --tip random-dots --tipmode dab --sheet 1024 --sizePx 80

# Q1 — bead baseline vs the thread regime (warp 0: the dash/length control)
node probe/run.mjs --gate q1 --tip random-dots --sheet 1024 --sizePx 80 \
  --tipmode stroke --tipalong arc --tipwrap repeat --tipMult 0.15 \
  --tipL 150 --lValues 8,100,150,200,300 --zoom 1

# the warp grid at the chosen L
node probe/run.mjs --gate sweep --tip random-dots --sheet 1024 --sizePx 80 \
  --tipmode stroke --tipalong arc --tipwrap repeat --tipMult 0.15 \
  --tipL 150 --lValues 150 --warpValues 0,0.10,0.20 \
  --warpAlongValues 1.1,2.8 --warpCellsValues 0.5,1,2 --zoom 1

# full-stroke crops for lane-length / wave measurement
node probe/run.mjs --gate sweep ... --warpValues 0,0.2 --warpAlongValues 1.1 \
  --warpCellsValues 0.5 --cropFull 1 --zoom 1

# emboss arms and the size ladder, both lights
node probe/run.mjs --gate emboss ... --warp 0.2 --warpAlong 1.1 --warpCells 0.5 \
  --emboss 8 --zoom 2
node probe/run.mjs --gate size ... --sizeValues 24,64,256,1024 --emboss 8 \
  --light default|raking --zoom 2

# identity / parity / the non-bristle control
node probe/run.mjs --gate ids|parity|stamp ...
```

Defaults: `--tip random-dots`, `--tipL 150`, `--tipwrap repeat`, `--warpCells 2`,
`--warpAlong 1`. Flags are positional `--name value`; **pass them explicitly** (zsh
does not word-split an unquoted `$VARS` — a batched `$BASE` silently drops every flag,
and a flag the driver does not forward is equally silent: `warpCells`/`warpAlong` were
missing from `run.mjs` until rev 2). `--lValues`, `--warpValues`, `--warpAlongValues`,
`--warpCellsValues`, `--sizeValues` take comma lists; an empty list falls back to the
default (an empty string used to parse as L=0 and paint nothing).

## What to Expect

- Every gate writes `results/<gate>-<variant>.json` plus one PNG per arm (white,
  `-cover`, and `-relief` when emboss > 0).
- `neutral`: eight runs, four baseline/candidate pairs, identical digests.
- `q1`: baseline `beadLag 47`; every fibre arm `beadLag null`; the L sheet shows dashes
  at L=8 and threads at L≥100.
- `size`: 24 px is the real small arm — canonical 32…80 px is a flat band, so the
  64 px arm is byte-identical to 80 px by construction.

## Investigation Trail

1. **Tip authority (rev 2).** A mask derived from the UI screenshot is a thumbnail
   with the docker's contrast (fixed black level 29, dashed selection ring inset out);
   it is not the library bytes. Rev 2 loads the real `.mask` and keeps the screenshot
   as the control.
2. **The dash regime (rev 2).** L = 4…32 maps a 6–12 px dot to 5–40 px — the rejected
   "rows of short flat dashes". The along law is `(alongPx/hw)/L`, so the full tip
   height spans `2·L·hw` px; L must be ~100–300 for 150–600 px threads at hw ≈ 46.
3. **Empty comma lists (rev 2).** `&lValues=` (present but empty) parsed as `[0]` →
   `max(L, 1e-3)` → one tip row → a blank stroke (paper 0.966). Fixed with `strList`
   falling back on empty.
4. **Silent flags (rev 2).** The driver never forwarded `warpCells`/`warpAlong`; q1
   silently ran the defaults (cells 2 / along 1) while the sweep arms used the intended
   values, producing two different digests for the "same" config. Fixed and re-run.
5. **The flat size band (rev 2).** `sizeToEngineScale` returns 1 for 32…80 px, so
   "64 px" is the same render as 80 px. The true small arm is 24 px (scale 0.75).
6. **Compile-time variants.** `shaders.ts` reads `tipmode`, `tipalong`, `tipwrap`,
   `tipfilt` from the page URL **once at module load**; `tipmode=dab` compiles the
   shipped expressions verbatim and is the neutrality proof. No runtime branch exists
   in the shared law.
7. **GLSL declaration order.** The fibre law calls `perlinFbm`/`noise1`, which are
   declared after the shipped `tipMask` site; the law must move below them.
8. **The bounded seed.** A per-stroke *phase* is only meaningful with repeat; a raw
   seed offset pushed the across sample out of the inscribed disc (paper 0.966), and a
   full-width across phase swings density 0.13–0.30. U is bounded to ±5 %, V is free.
9. **The bead metric alone is insufficient.** The shipped `+` sign also shows no dab
   period at large L, yet its runs stay 5 px. Lane length, not autocorrelation, is the
   continuity metric.
10. **The latch.** The bead period is best read on a **high-passed** along profile
    (12-px box mean removed); the raw profile is dominated by the stroke's body/caps.

## Results

See `VERDICT.md` rev 2. Headline: the real tip's dots become continuous wavy threads
(lane median 256 px, p90 735) with no bead period; the shipped `+` sign stays
fragmented; every identity path is byte-identical; the look remains far thinner than
the reference because the tip is 9.6 % lit (paper 0.622 vs 0.027), and the emboss is
per thread without speckle but collapses at 1024 px (tip magnification + the shipped
thickness law).

## Limitations

- The probe cannot prove the engine *calls* the law at the right lifecycle points
  (live pointer vs scripted stroke end, bake replay, the stroke layer's merge): those
  are the implementation quick's gates.
- `uTipRotation` is deliberately ignored in fibre mode (the stroke direction defines
  the thread axis); textured presets that rely on a recorded rotation would change
  behaviour and need a product decision.
- The `stampFS`/`reliefFS` (non-bristle) path is **not** changed: it has no along
  uniform today. The spike measures that it stays byte-identical.
- Density is bounded by the tip's duty; this spike measures the gap, it does not close
  it. The next tip must be strand-shaped (dense lanes with thin gaps).
