---
name: efx-paint-solid-bristle
description: EFX paint Solid Bristle (Medium) response — bristle-solid, Solid paint (bristle-solid-paint) and the EIGHT shared surface responses (bristle-round/Gouache, acrylic, impasto-soft/hard, chalk, fiber-soft, solid, solid-paint; Pen 1B excluded): the study surface law and study tips, the stroke-anchored tip sampler (Tip blur, Sampling, Motion blur), Tip spacing (Projection | Brush | Spray, tipOffset), SolidTuning, dynamic Pressure size, the pressure-invariant base + Max size law (pressureTaperFactor), the stable tip heading law (tipHeading.ts), the corner tip law, the stroke end-cap law (uEndCap, BRISTLE_END_CAP_FULL_FRAC), the §4.2 run value-jitter bands (makeBristles), and Photo spray — the per-stroke photoTips bag (Dabs/count 2..8 / spread / sizeJitter / rotationJitter / opacityJitter) + tipColors series, the projected dab law, the tip colour source seam (setTipColorSource / resolveTipColorFeed), the FOUR-accordion Auto-color menu opened from the tools-rail FG colour thumb (Color | Auto color | Photo reveal | Photo spray — the four colour modes), the sidebar Color-tab sub-tab variant (RightPanelColorModesTab), the default dab image wc/default-oil-large on the 8 Medium surface responses, and the Dab brush — an independent session-only Paint-tab toggle (aquarelle-param-group-dabBrush, aquarelle-dab-brush-toggle, aquarelleDabBrushEnabled; never a fifth colour mode, never persisted) scatters the normal palette colour as a projected dab with no photo requirement while Solid color, Auto color or Photo reveal is the colour mode (reveal+dab scatters the reveal print), on the 9 Medium bristle responses (isBristleResponseId — the 8 surface responses + Pen 1B) or the 11 Watercolor responses via isDabBrushResponseId (WATERCOLOR_RESPONSE_IDS), with the spray-only photoSprayArmed Cmd marker, sprayCmdPrint (the spray Cmd print stays the neutral single tip) and depositScale / tipCoverDensity; the Dab brush toggle + five sliders are PER RESPONSE (response session memory, AquarelleResponseMemoryEntry.dabBrushEnabled + .photoTips; first visit and Paint-tab Reset land the defaults — toggle OFF, Dabs 5 / Spread 50 / Size jitter 40 / Rotation 100 / Opacity 100, AQUARELLE_PHOTO_TIPS_DEFAULTS); scripts keep the dab on replay (photoTips + tipColors copied fresh, AQTL v18). Keywords: Solid Bristle, Medium, bristle-solid, bristle-solid-paint, SURFACE_BRISTLE_RESPONSE_IDS, study tips, tip sampler, Tip blur, tip spacing, tipOffset, tipHeading, corner tip, end cap, uEndCap, pressureTaperFactor, Pressure size, Max size, SolidTuning, makeBristles, photo spray, Photo spray, photoTips, tipColors, rotationJitter, opacityJitter, wc/default-oil-large, projected dab, tip colour source, setTipColorSource, tipPigmentFor, photo-tips, FG thumb trigger, data-auto-color-trigger, PhysicsPaintAutoColorMenu, PhysicsPaintAutoColorPanels, RightPanelColorModesTab, Color modes tablist, sidebar Color sub-tabs, autoColorSprayDisabled, Dab brush, dab brush, dab brush toggle, Paint-tab dab group locked in Photo spray only (native disabled + title, aquarelleColorModeFrom, dabModeLocked), aquarelleColorModeFrom, dabModeLocked, aquarelle-param-group-dabBrush, aquarelle-dab-brush-toggle, AquarelleGlobalsPanel, aquarelleDabBrushEnabled, isDabBrushResponseId, isBristleResponseId, Pen 1B photo reveal, Pen 1B photo spray, reveal + dab scatter, sprayCmdPrint, isWatercolorResponseId, WATERCOLOR_RESPONSE_IDS, photoSprayArmed, setPhotoSprayArmed, tipDepositScale, depositScale, tipCoverDensity, four-accordion Auto-color menu, four colour modes, dab brush per response, per-response dab memory, response session memory, AquarelleResponseMemoryEntry, AQUARELLE_PHOTO_TIPS_DEFAULTS, resetAquarelleDabBrushDefaults, first visit dab defaults, Paint-tab Reset dab defaults, scripts keep the dab, photoTips fresh copy, cloneEngineForScript, cloneEngine, photo-tips.md. References: references/ — read shared-engine.md first. Related: efx-paint-emboss-light, efx-paint-decal-relief. Load before touching the Solid Bristle response, its engine predicates, its tuning bag, the pressure/size law, the tip heading law, the end-cap law, or the Render tab Brush & tip rows.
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
| Dynamic size law (`solidPressureRadius`, `pressureTaperFactor` — pressure-invariant Medium surface base, Max size, the 512 px dual-band top-bar control: blue Brush size thumb, yellow Max size thumb) | `references/dynamic-size.md` |
| The tip sampler (`STUDY_TIP_MASK`; the live Tip blur / Sampling / Motion blur rows) | `references/tip-sampler.md` |
| Tip spacing (`Projection \| Brush \| Spray`, `tipOffset`, the Paint tab's three-mode group band) | `references/tip-spacing.md` |
| Stable stroke heading (`tipHeading.ts`, the hover cursor ring) | `references/tip-heading.md` |
| Corner tip law (span foreshorten, look-ahead hold, corner commit + miter, corner tip fade) | `references/corner-tip.md` |
| Bristle stroke end-cap law (pen-lift collapse tail held, completed at body width, uEndCap cap, tail budget) | `references/stroke-end-cap.md` |
| Photo spray and Dab brush — the per-stroke `photoTips` bag (Dabs/count 2..8 / spread / sizeJitter / `rotationJitter` / `opacityJitter`) + `tipColors` series, the projected dab law, the tip colour source seam (`setTipColorSource`, `resolveTipColorFeed`), the FOUR colour modes + the four-accordion Auto-color menu opened from the tools-rail FG colour thumb (Color \| Auto color \| Photo reveal \| Photo spray), the sidebar Color-tab sub-tab variant (`RightPanelColorModesTab`), the default dab image `wc/default-oil-large` (surface-only), the independent Dab brush toggle + Paint-tab "Dab brush" group (`aquarelle-param-group-dabBrush`, `aquarelle-dab-brush-toggle`, `aquarelleDabBrushEnabled`, five GlobalSliders bound to `aquarellePhotoTips`; gate in normal/auto/photo mode at all three seams, no photo requirement, `isDabBrushResponseId`, `isBristleResponseId`, `WATERCOLOR_RESPONSE_IDS`, `photoSprayArmed`, `sprayCmdPrint`, `depositScale` / `tipCoverDensity`, record option (a)), the PER-RESPONSE dab memory (toggle + five sliders ride the response session memory — `AquarelleResponseMemoryEntry.dabBrushEnabled` + `.photoTips`; first visit and Paint-tab Reset land `AQUARELLE_PHOTO_TIPS_DEFAULTS` via `resetAquarelleDabBrushDefaults`), scripts keep the dab on replay (fresh `copyPhotoTips` + `[...tipColors]` copies in `cloneAquarelleEventForScript` / `replaceClipboardFromPersisted` and `withAquarelleReplayGrid`), the `photo-tips` probe scenario (incl. the jitter, penPrint and revealDabScatter rows), neutral identity (bag absent = zero extra draws) | `references/photo-tips.md` |
| The surface law (`displaySurfaceFS` / `displaySurfaceLayerFS`, the RG16F per-pixel marker, the per-stroke Emboss amplitude (paint relief only) and the paper-level `uPaperEmboss` paper tooth, the progressive Replace law (reliefReplace ceiling, per-dab pen-pressure/speed drive, RG Y-lane per-texel weight slbReplaceW / layerReplaceW / mlbFieldY), the relief grain leveling laws — MEDIUM_BURIAL_THICKNESS burial table, Law 1 burial + Law 2 equalization, `liveReliefEq` unit 7, `bristleReliefUnifiedFS` + `unifiedFBO`, the Medium edge-thickness ridge — `reliefEdge` 0..100 canonical key, 8 Medium surface presets 20 / Pen 1B 0, the Paint tab Relief group `Edge thickness` row beside Emboss, `RIDGE_GLSL` `ridgeEdge` + `ridgePress`, `edgeTerm` with `ridgePress(uEdgePress)`, `ridgeBasePress`, the pressure split `RIDGE_PRESS_POW` 2 / `RIDGE_BASE_SPLIT` 0.25, the tilt law, probe row 11, §4.2 run value-jitter bands (quick 261223-pep: `makeBristles` dark 18 % 0.94–0.99, light 12 % 1.02–1.06, neutral 0.96–1.04, thresholds / ±4 % jitter / 6 + 8 draw order unchanged, geometry identical — paint colour only)) | `references/surface-law.md` |
| Live tuning (`SolidTuning` document bag, persistence, the Medium Settings sheet, the Render rows) | `references/solid-tuning.md` |
| Seams and files (concern → file map) | `references/seams-and-files.md` |
| Verification gates (tests, probes, UAT rows) | `references/verification-gates.md` |

The water dilution law (quick 261223-nih — the wet tools erode thickness on
their own wet footprint: `RELIEF_DILUTE_GAIN` 0.25 / `RELIEF_DILUTE_MAX` 0.5,
`reliefDilute`, gate `brushGroupOf(b) === 'watercolor'` + the Water tool,
Medium + Pen 1B group `'acrylic'` unaffected, probe row 12 `water-dilute`)
lives in `Skill("efx-paint-decal-relief")`; its surface pins are in
`references/surface-law.md` and `references/verification-gates.md`.

The §4.2 run value-jitter bands (quick 261223-pep): `makeBristles` narrows only
the two coloured run-reflectance bands — dark 18 % of runs 0.94–0.99 (was
0.80–0.92), light 12 % 1.02–1.06 (was 1.04–1.12); neutral 0.96–1.04, thresholds
0.18 / 0.3, ±4 % fibre jitter and the 6 + 8 draw order unchanged — so the dark
ribbon inside a Medium stroke softens while the geometry stays identical and the
paint colour is the only intended change (probe tooth-burial: pigment digests +
`digestPaper` / `digestRelief` re-baselined — a tiny colour-gated pickup drift
reaches the gather coverage; every row verdict unchanged). Details in
`references/surface-law.md` and `references/verification-gates.md`.

The pressure-invariant surface base + Max size (quick 261224-j3y, artist
ruling 2026-12-24; UAT rows PENDING): for the eight Medium surface responses
`pressureTaperFactor` (bristles.ts, package root) returns 1 so the base is the
full-pressure `size[1]` and the Max size px addition is the ONLY pressure-size
term — `diameter(p) = brushPx + maxPx·p`, Max size 0 = exactly the Brush size
at every pressure; the three mirrors (Engine.brushRadius, aquarelleFootprint,
aquarelleStrokeBand) share the ONE helper; the top-bar dual-band slider runs
on ONE 512 px track (yellow thumb pinned at the track end, merged at 512) and
the visible label reads "Max size"; watercolor / Pen 1B keep the exponent
taper. Details in `references/dynamic-size.md`,
`references/verification-gates.md` and `references/seams-and-files.md`.

The bristle stroke end-cap law (end-cap-du-brush, artist UAT approved
2026-12-25): the stroke ends at its BODY WIDTH — a pen-lift pressure collapse
never narrows it and never adds a taper ("the end cap like the start cap"). A
non-first sample whose footprint falls below `BRISTLE_END_CAP_FULL_FRAC` (0.9) ×
the body radius is an END-CAP TAIL sample: held in `s.tailSamples`, not
stamped; a later full-width sample replays the tail byte-identically; on the
ending tick the tail replays with its pressure pinned to the anchor pressure so
the stroke completes at the body width along the recorded path and the shipped
ending block closes it with the normal `uEndCap` cap; a tail held past
`BRISTLE_END_CAP_TAIL_MAX` (96) samples re-baselines to the light width. Details
in `references/stroke-end-cap.md`, `references/verification-gates.md` and
`references/seams-and-files.md`.
