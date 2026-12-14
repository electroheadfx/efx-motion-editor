# The tip sampler (STUDY_TIP_MASK)

**The tip sampler (`STUDY_TIP_MASK`; study arm for the Solid Bristle crops
only, shared arc + rows for every surface response).** The study crops
(`uTipStudyRibbon`) sample in the STROKE's frame (`uTipStrokeAxis`), never the
brush-rotated dab frame: the dab-invariant arc `uAlongPx - qs.y*hw`, analytic
curvature (`uTipCurvature`), one tip height per `2*uTipAlongStretch`
half-widths (size-relative). U runs along the arc, V across; LOD 0 (mips would
average the porous alpha away), threshold smoothstep(0.005, 0.22) with cull
≤ 0.004, multiplied into the gather coverage. NO phase offset and NO per-dab
hash: one path / size / direction paints ONE motif at any speed or pressure.
Non-study tips on every surface response sample on the same cumulative arc
with the chip's strip orientation (x across, y along) and the recorded `uTipRotation`,
plus three live Render-tab rows: Tip blur PRE-FILTERS the chip (a mip bias
before the stamp, never a smear of applied paint; 0..1000 linear over
SOLID_TUNING_BANDS), Sampling multiplies the along-stroke repetition
(0..5000 linear over SOLID_TUNING_BANDS), Motion blur is seven MAX taps along
the arc (0..1000 linear over SOLID_TUNING_BANDS). The chip is never stretched and never
phase-shifted per dab. Every non-surface brush keeps its exact sampler programs.
