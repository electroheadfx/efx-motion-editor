# The surface law (displaySurfaceFS / displaySurfaceLayerFS)

**The surface law (surface responses, `displaySurfaceFS` /
`displaySurfaceLayerFS`).** A document R16F marker (NEAREST, 7th pool-0 layer,
written by every surface-response deposit from the raw gather alpha,
smear-free; carried by the sheet snapshot, undo, capture/restore and
clear/reset/resize) isolates the law PER PIXEL: the display computes the
shipped shade and the study shade and blends by the marker, so a non-surface
stroke beside a surface-response stroke keeps its shipped relief. The study
term: the engine thickness mapped at `SOLID_FILM_SCALE`, the buried paper
tooth from `paper.g` (ONE tooth drives the deposit gate AND the lit relief;
the `SOLID_TOOTH_LO/HI` band keeps the shipped threshold's mean and spread),
the hybrid preset amplitudes (relief, shade lift, cavity, gloss, soft diffuse
normals — the `SOLID_*` constants), paper depth and body grain. The **Emboss
row is the ONE amplitude control**: 0 returns the shipped shade exactly,
ascending rows scale the study delta; Bristle Solid's deposit uses the fixed
reference (`SOLID_EMBOSS_REFERENCE`), every other surface response uses its
own Emboss row, and no response applies Emboss twice. A flat / intensity-0 /
zero-thickness texel stays exactly shipped.
