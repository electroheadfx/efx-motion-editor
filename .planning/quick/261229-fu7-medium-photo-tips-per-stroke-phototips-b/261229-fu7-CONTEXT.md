# Quick Task 261229-fu7: Medium photo tips — per-stroke photoTips bag (count, spread, sizeJitter) on the 8 Medium surface responses - Context

**Gathered:** 2026-12-29
**Status:** Ready for planning

<domain>
## Task Boundary

Implement `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md` exactly: a per-stroke `photoTips?: { count, spread, sizeJitter }` bag on the 8 Medium surface responses, a projected dab (each dab emits `count` full Medium tips around the direction frame), per-tip photo colour sampled at each tip's landing position (the Auto-color Photo source sampler), a recorded `tipColors` series (self-contained replay, never re-sample the photo), a Paint-tab `Photo tips` group, probe two-colour photo + replay digest + live-vs-committed, skill docs, and byte-identical existing records/baselines.

</domain>

<decisions>
## Implementation Decisions

### Spread distribution
- Disc around the dab centre: each tip lands anywhere in a disc of radius `spread × r` around the dab centre (isotropic). The direction frame (pen tilt azimuth when |tilt| > 12, else the stable stroke heading `tipStrokeAngle`) still anchors the RNG/frame; no fan bias.
- Deterministic from the seeded stroke RNG with the same draw order live and replay.

### Photo read caching
- Measure first: call `readImagePixelHex` once per tip per dab (1×1 scratch canvas drawImage + getImageData); the probe reports the per-stamp cost at count 2..8 and the photo read count (one read per tip per dab). Add an ImageData cache only if the measurement demands it (spec Risk #6).

### UI defaults
- Photo tips toggle starts OFF.
- When enabled: Tips `5`, Spread `50 %`, Size jitter `40 %` (as defaults for newly enabled photo-tips strokes; per-stroke snapshot at press like `tipOffset` / `solidPressureSize`).

### Claude's Discretion
- Exact RNG draw order for the per-tip offsets/radii, how the tip colour source is threaded into the engine (callback live / iterator over recorded `tipColors` on replay), the probe scenario naming, and every implementation detail already fixed by the spec.

</decisions>

<specifics>
## Specific Ideas

- Follow the spec's "The law" sections 1–7 verbatim: bag + codec + Roto schema; projected dab = full Medium dab per tip (`carrierPass` + `bristleInk` + relief/ridge with its own dx, dy, dr); per-tip pigment swaps `this.pigment` around `carrierPass` + `bristleInk` (the `stampScripted` precedent), `c/c0/c1` per tip; `beginBristles` stays per stroke; blend = sequential deposit + shipped pickup; no photo object → mode gated (greyed).

</specifics>

<canonical_refs>
## Canonical References

- `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md` (the law, anchors, acceptance, gates, risks)
- `SPECS/v2.2.1/GSD-CONTEXT-auto-brush-medium-projection.md` (artist request context)
- Prior related quick tasks: `.planning/quick/261227-ikj-…` (auto-color continuous, `colorStops` + per-sample pigment replay), `.planning/quick/261227-e2b-…` (photo placement pickup)

</canonical_refs>
