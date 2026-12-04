---
spike: 011
idea: grain-engine
name: grain-engine
type: standard
validates: "Given the forward arc→pixel grain sweep prototype at like-for-like stroke width (reference pink = 134 px inked), when the grain/hair model is evaluated on the studio's Cold Press sheet with the current parameter set, then the candidate reproduces the reference's strand signature (acAlong 0.882 / acAcross −0.127) and holds the artist's visual pick, and the port is costed"
verdict: OPEN — RECORD ONLY (no new investigation)
related: [007, 008, 009, 010]
tags: [webgl2, acrylic, bristles, strands, grain, forward-sweep, stroke-space, relief, spike-011]
---

# Spike 011 — Grain engine

**Status: OPEN — RECORD ONLY (2026-12-04).** This spike records the successor
to spike 010's stop condition. It does not start a new investigation: the
prototype, the law, the measurements and the rejected roads are already in
hand. No agent renders, no image generation, no CPU shader twin, no dev
server.

## What This Validates

Can the **forward arc→pixel grain sweep** reproduce the artist's reference at
**like-for-like stroke width** (the reference pink stroke is 134 px inked),
hold the **010 anisotropy gate** (acAlong 0.882 / acAcross −0.127 for pink;
0.818 / −0.156 for blue) and the **artist's visual pick**, with a **costed
port plan**?

## Why this spike exists

Spike 010 closed on its recorded stop condition: the one-shot stroke-space
lattice + G0 relief port is **rejected**; relief is paused; no shipped change.
The G0 relief law is a per-dab accumulation law, and the one-shot raster writes
each texel once, so "height ∝ covering dabs" has no representation there
(`../010-stroke-space-carrier/CARRIER-THICKNESS-DESIGN.md` §8).

After that stop condition a **different law** was built and proved as a
standalone prototype: a **forward grain sweep**. The brush is swept along the
centreline; every grain stamps its band; the paint at a pixel is what the hairs
carried when they passed, not the sum of every dab that covered it. It is a new
law (**S1**), not a G0 port. Its headline measurement is the strand signature:
acAcross is negative where the per-dab gather read +0.003.

That law is **not a result of spike 010**. It is handed to this spike.

## Evidence in hand — do not re-derive

| file | what it is |
|---|---|
| `prototype.html` | the canonical standalone prototype (67,701 bytes, from `SPECS/bristle-strand-engine/` at 2026-12-04 17:38); self-contained, no dependency, no network, no server. Reference path fixed for this folder (`../009-bristle-strand-engine/reference/reference-pink.png`), absolute fallback and drag-and-drop kept |
| `grain-params-1337.json` | a saved working parameter set (15:36 snapshot, seed 1337) — the artist iterates the prototype directly, so the page's live state may be newer |
| `checkpoints/prototype-accepted-1648.html` | the accepted look before the paper |
| `checkpoints/prototype-accepted-1655-paper.html` | the accepted look with the Cold Press paper |
| `GRAIN-ENGINE-README.md` | the prototype's own spec (current copy from `SPECS/`, paths updated for this folder) |
| `../010-stroke-space-carrier/GRAIN-ENGINE-PROOF.md` | the durable proof record and the diagnostic trail; §8 is the rejected-road list |

Already recorded, not to be re-derived:

- the reference measurements: 134 px inked height, ~5.3 bright channels per
  column (≈14.6 px apart), hair autocorrelation lag 1 = −0.43 and ≈0 for lags
  2…16, luma p5/p50/p95 42.7/78.2/243.2, chroma mean/std 156.8/66.3, core split
  68 % saturated / 25 % mid / 7.4 % near-white, acAlong/across 0.882/−0.127;
- the like-for-like gate and its calibration (sheet 512, 134 px inked height);
- the 009/010 neutral identity digests — acrylic `1379f37c / 5572b9d4 /
  f3726c85 / f015702d`, watercolor `acd8c77f / 00c17168 / 9fc6aa60 /
  7f317f48`;
- the rejected roads (`GRAIN-ENGINE-PROOF.md` §8): the 008 tip-advected field;
  replay-time strips / K-strokes; instanced quads; a per-strand table alone;
  native-bristle narrow profiles; scaling coverage by a fibre factor; the
  Fibers trellis on; the 31-lane comb at 4.08 px; the 72-hair random bundle;
  the stratified hair lattice; the grid-noise tooth; the per-hair relief; the
  inverse pixel→arc map; the nearest-neighbour profile lookup; the square box
  tooth filter; the per-grain end arc; the per-grain independent undulation
  phase.

## The current correction round (artist-driven)

The artist iterates `prototype.html` directly. The corrections on the table are:

1. the **entry fan** — the reference's left end fans into separated hairs;
2. the **ragged silhouette** — the prototype's mass is smoother and more
   regular than the reference;
3. the **paper slivers** — too little bare paper shows through (fracWhite
   0.02 vs 0.074).

These are prototype corrections, not engine changes. No agent render is
produced for them.

## Scope guards

- No agent renders, no image generation, no CPU shader twin, no dev server.
- `packages/efx-watercolor` and `app` are untouched.
- The prototype lives in this folder — the single home. Do not create a second
  working copy; `SPECS/bristle-strand-engine/` is a one-line pointer.
- No push.

## Stop condition

The artist rejects the look after the current correction rounds, **or** the port
needs a geometry path the engine cannot carry — **record and stop**. Do not
re-tune the rejected families.

The known geometry risk is recorded: `gl.ts` exposes exactly one geometry path
(a full-screen triangle, a 2-float attribute, no index buffers, no
`drawElements`), so the forward sweep needs a ribbon mesh (a second attribute
for the arc coordinate) or an explicit multi-hit loop
(`GRAIN-ENGINE-PROOF.md` §7). If that cannot be carried, the stop condition
applies.

## How to run

```bash
open .planning/spikes/011-grain-engine/prototype.html
```

No server, no dependency. The reference loads from
`../009-bristle-strand-engine/reference/reference-pink.png` by relative path;
an absolute fallback and drag-and-drop are kept.

## Port plan (only after the artist's pick)

`GRAIN-ENGINE-PROOF.md` §7 carries the five-stage plan: prototype pick → the
flag-gated forward sweep in the 010 workbench (ribbon mesh or multi-hit loop) →
carrier rows + recorded arc interval → incremental live preview with
live↔committed parity → self-overlap verification → cost on the packaged build.
It is **not** started here.

## Investigation Trail

None in 011 — this is a record. The diagnostic trail (corduroy, spaghetti,
moiré, the focal fan, the spokes, blocks, the sunburst, crossing channels) is
inherited from `../010-stroke-space-carrier/GRAIN-ENGINE-PROOF.md` §4/§8 and
must not be re-derived.

## Results

No new results. The inherited prototype state is automated-ready: its metrics
are computed with the in-page port of `probe/measure-band.mjs`, and the
artist's visual pick is the gate. The latest recorded run reads acAcross −0.106
against the reference's −0.127 (the per-dab candidate read +0.003); the
fine-contrast `hp3Std` is deliberately below the reference's because matching
it reintroduces the moiré (`GRAIN-ENGINE-PROOF.md` §5). These numbers are
inherited evidence, not a 011 result.

No shipped change. No push.
