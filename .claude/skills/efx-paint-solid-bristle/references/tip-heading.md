# Stable stroke heading (tipHeading.ts)

**Stable stroke heading (quick 261209-q4m).** The per-stamp tip frame rides
ONE exported stable stroke heading law (`tipHeading.ts`): the stroke-anchored
heading holds its angle and curvature while the travelled distance stays
below the minimum (2 px at the working height, or 0.1 × the footprint
radius, whichever is larger); micro-segments feed an accumulated-net-chord
window that never moves on in-place tremor, and crossing the window takes
the window's own direction. Trusted segments keep the per-stamp analytic
frame, so fast/accelerated strokes are unchanged; the curvature is floored
and clamped so micro-segments cannot spike it. The law is stroke-anchored
and deterministic (same feed, same frames). The hover preview ring reads the
SAME exported law through `aquarelleFootprint` (`advanceCursorHeading`) —
preview = render — while Pen 1B and every non-surface brush keep their
shipped paths.
