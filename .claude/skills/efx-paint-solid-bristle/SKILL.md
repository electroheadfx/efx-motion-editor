---
name: efx-paint-solid-bristle
description: EFX paint Solid Bristle (Medium) response — bristle-solid, Solid paint (bristle-solid-paint), and the EIGHT shared surface responses (bristle-round/Gouache, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, solid, solid-paint; Pen 1B excluded): the study surface law and study tips, the stroke-anchored tip sampler (Tip blur, Sampling, Motion blur), Tip spacing (Projection | Brush | Spray, tipOffset), the SolidTuning document bag and panel, dynamic Pressure size (pen pressure; the px addition serves all eight Medium surface responses, stacking on the preset taper — SURFACE_BRISTLE_RESPONSE_IDS), the stable stroke heading law (tipHeading.ts), the corner tip law (span foreshorten, look-ahead hold, corner commit + miter, corner tip fade), and the relief grain leveling laws (MEDIUM_BURIAL_THICKNESS burial table, uMarkerBurial / uSolidLiveBurial / uSolidBurialThick / uBurialOn / uHasReliefRead, uLevelActive / uLevelBase / uKeepBase / uLevelRadiusPx / uBurialThick / uCoverTarget / uStrokeFilmRead / uReliefStart, liveReliefEq on unit 7, reliefStart / reliefRead / strokeFilm / strokeFilmRead + unifiedFBO, tooth-burial v3 probe), the Medium thickness pressure taper (quick 261222-sdc: reliefTaper, RELIEF_TAPER_LOW 0.28 / RELIEF_TAPER_P_LO 0.25 / RELIEF_TAPER_P_HI 0.60 / RELIEF_TAPER_HIGH, reliefPress, SOLID_HEIGHT buryFromPress 0.25-0.60, probe row 9 pressure sweep), and the UAT round-1 Studio-screen display law (uPaperFond, fondComp, paperFondAligned, probe row 8 corrScreenPaperLuma). Keywords: Solid Bristle, Medium, surface response, shared surface engine, study tip, tip sampler, motif, surface marker, SolidTuning, solidTuning, setDocumentSolidTuning, coalesceTuningGesture, tuningCacheTerm, Pressure size, dynamic size, pen pressure, Tip blur, Sampling, Motion blur, Tip offset, tip period, offset gather permutation, stamp mode, one dab per stroke, tipOffset, Pen 1B, stable stroke heading, slow draw, tip rotation, tip frame, cursor ring, preview = render, tipHeading, curvature floor, net-chord, corner tip law, apex fan, span foreshorten, corner commit, miter, corner tip fade, TIP_CORNER_FADE_BAND, look-ahead hold, held dab, frameK, holdArc, no slowdown, relief grain leveling, MEDIUM_BURIAL_THICKNESS, burialThickFor, uMarkerBurial, uSolidLiveBurial, uSolidBurialThick, uBurialOn, uHasReliefRead, uLevelActive, uLevelBase, uKeepBase, uLevelRadiusPx, uBurialThick, uCoverTarget, uStrokeFilmRead, uReliefStart, liveReliefEq, unit 7, reliefStart, reliefRead, strokeFilm, strokeFilmRead, unifiedFBO, bristleReliefUnifiedFS, tooth-burial, reliefTaper, RELIEF_TAPER_LOW, RELIEF_TAPER_P_LO, RELIEF_TAPER_P_HI, RELIEF_TAPER_HIGH, reliefPress, thickness pressure taper, uPaperFond, fondComp, paperFondAligned, corrScreenPaperLuma, row 8, row 9. Load before touching the Solid Bristle response, its engine predicates, its tuning bag, the pressure/size law, the tip heading law, the relief grain leveling laws, the thickness pressure taper, or the Render tab's Brush & tip rows.
---

# EFX Paint — Solid Bristle (the Medium response, shipped 2026-12-07/08; shared engine since 2026-12-09)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). `Skill("efx-paint-edge-layer")` governs the edge
layer every bristle response shares; `Skill("efx-paint-emboss-light")` governs
the shading the surface law builds on.

This file is the router: the laws live in `references/` beside this SKILL.md.
Read ONLY the reference file(s) matching what you are about to touch — do not
load the whole set. When unsure which law applies, read
`references/shared-engine.md` first.

| Topic | Reference file |
| --- | --- |
| Response identity, landing bag, the SHARED ENGINE RULE, the Pen 1B exception, bundled study tips | `references/shared-engine.md` |
| Dynamic Pressure size law (`solidPressureRadius`, the top-bar dual-band Pressure size — blue Brush size thumb, yellow Pressure size thumb) | `references/dynamic-size.md` |
| The tip sampler (`STUDY_TIP_MASK`; the live Tip blur / Sampling / Motion blur rows) | `references/tip-sampler.md` |
| Tip spacing (`Projection \| Brush \| Spray`, `tipOffset`, the Paint tab's three-mode group band) | `references/tip-spacing.md` |
| Stable stroke heading (`tipHeading.ts`, the hover cursor ring) | `references/tip-heading.md` |
| Corner tip law (span foreshorten, look-ahead hold, corner commit + miter, corner tip fade) | `references/corner-tip.md` |
| The surface law (`displaySurfaceFS` / `displaySurfaceLayerFS`, the RG16F per-pixel marker, the per-stroke Emboss amplitude, the progressive Replace law (reliefReplace ceiling, per-dab pen-pressure/speed drive, RG Y-lane per-texel weight slbReplaceW / layerReplaceW / mlbFieldY), the relief grain leveling laws — MEDIUM_BURIAL_THICKNESS burial table, Law 1 burial + Law 2 equalization, `liveReliefEq` unit 7, `bristleReliefUnifiedFS` + `unifiedFBO`) | `references/surface-law.md` |
| Live tuning (`SolidTuning` document bag, persistence, the Medium Settings sheet, the Render rows) | `references/solid-tuning.md` |
| Seams and files (concern → file map) | `references/seams-and-files.md` |
| Verification gates (tests, probes, UAT rows) | `references/verification-gates.md` |
