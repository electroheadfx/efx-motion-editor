---
gsd_state_version: "1.0"
milestone: v2.2.1
current_phase: 67
current_phase_name: Relief, Grain & Light Response
status: verifying
stopped_at: Completed quick task 270101-kz9 — UAT APPROVED (artist) 2027-01-01
last_updated: "2027-01-01T18:41:28.000Z"
last_activity: 2027-01-01
last_activity_desc: "Medium relief crest light — quick 270101-kz9: ONE additive crest light on the Medium surface display arm — crestLift = solidAmp × max(studyShadeC − 1.0, 0.0) × RELIEF_CREST_GAIN (4.0), added to the lit transmittance after the glint, bounded at paper white, surface permutations only (neutral bytes identical); mode-4 + paper-path litLinear neutral shortcuts close on crestLift == 0.0; relief-crest probe scene + committed baseline (recalibrated bars crestLiftMin 0.03 / crestMaxLiftMin 0.3, nearPaperLumaMin 0.7 fringe exclusion) + compare invariant (reliefCrestFailures); skill docs; UAT APPROVED (artist) 2027-01-01 (11/11 rows). Previous: Watercolor photo-colour — quick 270101-fsi: the hand-drawn watercolor stroke carries a colour per point — Quick 10 re-sample stops every autoColorResamplePx px of travel (grid 2/4/16 px unchanged, photo/canvas source), dense colorStops (one stop per processed sample), linear-sRGB gradient between consecutive stops along the path (sampleStopColors — the sampleVectorColors twin, arc-length station), per-sample pigment on Sample.pig -> pigFrom/pigTo -> pigmentAt (same advanceSample path live and scripted; no mid-stroke setPigment), press sample pigment; watercolor-gradient probe scene + baseline, harness pins, skill docs; UAT round 1 cfa642d77 (dense stop index = samples.length + offset — the pendingSampleCount subtraction broke strict ascent on an undrained queue: save refused engine.colorStops); UAT APPROVED (artist) 2027-01-01 (6/6 rows). Previous: Studio sidebar + timeline grips — fast 261231: right-panel toggle moved to the sidebar's left edge as a grip dot-grid in the 11 px gutter (toggle band 11 px, padding-left 2 px, 3 px gap to the tabs, 180 ms slide-in open/close animation, prefers-reduced-motion off); timeline strip handle is the same dot-grid at the top edge with the header row lowered 8 px (STRIP_CHROME_HEIGHT_PX 140) so it never overlaps the Log capsule; shared deterministic StudioGripDots SVG (19 dots, 2x2 blocks on a 4 px pitch, #9aa1aa, crispEdges — parity-proof, replaces the lucide Grip* stacks); Color-tab swatch grid square + gapless (gap 0, radius 0); UAT APPROVED (artist) 2026-12-31. Previous: Studio slider themes — quick 261231-lng: SliderStepper gains theme led-ladder | rack-knob (theme absent renders the legacy tree byte-identical; themed nodes carry only slider-stepper-themed* class tokens so the studio !important overrides stay untouched); LED ladder theme (label row + LED counter, 22 px -/+ cells, segmented strip with caret, dualBand blue/yellow runs; UAT round 1 grey disabled progress, item separators, 3-up rows justified; UAT round 2 LED counter beside its label, full-height top-bar separators with more space); rack-knob theme (44 px dial arc/ticks/cap/needle, - value + row, wrapping white label, absolute angle grab via knobFractionFromPointer; UAT round 3 the central cap drags relatively — knobPressOnCap / knobRelativeFraction, KNOB_DRAG_SPAN_PX 120 — while the ring keeps the absolute angle jump); top bar led-ladder (TopBarSlider + inline Eraser strength; dual band still wired; bar height 58 unchanged); Paint tab 4-up rack grid via rackRows/rackRowTheme/rackSpacerCount + descriptor-list top rack (Brush size · Max size · Opacity · Grain) + Paint-tab Max size (SolidTuning.pressureSize 0..500, surfaceBrushContextFor gate); Studio modals on the same themes + chunk law (Stroke settings, Photo Reference, Audio, Textures, BrushResponsePanel, MediumSettingsPanel, Motion, Play Script); UAT round 1 also converted Track/Onion/Motion/Render/Paper/Auto-color tabs + no uppercase labels; UAT round 2 color sub-tab 12 px top pad + photo reference slider padding; UAT APPROVED (artist) 2026-12-31 (18/18 rows) after 3 live-UAT polish rounds (ab996e401..4d99f0d9c). Previous: Pen 1B photo reveal / spray / dab + Dab brush in Photo reveal — quick 261230-suy: Pen 1B joins photo reveal through the NEUTRAL print gathers — BRISTLE_PRINT_GATHER_NEUTRAL = the extended BRISTLE_GATHER + BRISTLE_PRINT_UNIFORMS (the print alpha's g.shape needs the extended gather), bristleDepositPrintNeutralFS / bristleCoverPrintNeutralFS / bristleCoverLayerPrintNeutralFS / bristleMarkerPrintNeutralFS via the shipped photoPrintDeposit/Cover/Marker helpers, printGatherNeutralProgram selected in gatherProgram's non-surface branch before basePickupActive (the layer path too; bristleRelief un-swapped); the photoPrint dab guard reads isBristleResponse(this.brush) (9 Medium bristle responses + 11 watercolor); new isBristleResponseId (9 Medium bristle responses = 8 surface + Pen 1B) drives the photoTips attach gate (with isWatercolorResponse; sprayDefaultMask + solidPressureSize stay surface-only), the three spray gates (snapshot, live sprayEnabledForSelection, autoColorSprayDisabled) and isDabBrushResponseId('brush'); the dab colour-mode arm is normal | auto | photo at the snapshot gate, the live bind and the press seam — reveal+dab scatters: the tip loop scatters a photoPrint stroke carrying a bag unless the new pointerdown-only sprayCmdPrint flag (default false in scriptBegin, never recorded; the spray Cmd print stays the ONE neutral tip) and the print-scatter tips call tipColorSource (the (() => null) reveal+dab source records base-colour tipColors — the { photoTips, tipColors } pair); the AquarelleGlobalsPanel dab lock is spray-only (dabModeLocked = dabColorMode === 'spray'); probe rows penPrint + revealDabScatter in the photo-tips scenario, re-recorded baselines/photo-tips.json (compare PASS; every other baseline byte-identical); five skill docs; UAT APPROVED (artist) 2026-12-31 (11/11 rows). Previous: Dab brush colour-mode gating + Auto-color Photo source from the document Photo Reference — quick 261230-rcz: the Paint-tab Dab brush group (AquarelleGlobalsPanel) is native-disabled (toggle + five sliders, row-wrapper title) in Photo spray / Photo reveal through ONE pure aquarelleColorModeFrom precedence (reveal > spray > auto > normal; aquarelleColorMode() delegates via .peek(); the three mode signals are subscribed with narrow reads, the per-response dab state is untouched and re-enabled with its remembered state on leaving); Auto-color Photo source availability mirrors Photo spray — autoColorPhotoSourceAvailable(frame, layerId, projectWidth) = painted placement OR frame-resolved document Photo Reference (resolvePhotoReferencePlacementAt), shared by the render-body autoColorPhotoAvailable and the two sampling seams via effectiveAutoColorSource; the sampler is unchanged; four skill docs updated; UAT APPROVED (artist) 2026-12-30 (7/7 rows). Previous: Editor paint density parity — quick 261230-oqo: the Studio live underlay resolves the same committed base as the capture pin (resolveAquarelleBaseFrame in roto/aquarelleFrameBytes.ts — usable display > usable key payload > display as-is; shared AQUARELLE_PLACEHOLDER_MAX_BYTES = 256; loader getKeyPayloadFrame + physicalSourceKeyPayloadFrame in useRotoReferenceController.ts); a ≤256-byte placeholder display no longer blanks the underlay (isFullyOpaqueRaster → setUnderlay(null)), so the Studio shows the committed density and the editor cache is no longer denser (paper texture shows through); parity-cache skill law 9; UAT APPROVED (artist) 2026-12-30 (8/8 rows). Previous: Dab brush follow-up after live UAT — quick 261230-mz4: per-response Dab brush memory (each brush response remembers its own dab toggle + five photoTips slider values; first visit restores toggle OFF + defaults); Paint-tab Reset lands dab OFF + defaults; scripts keep the dab on replay (clipboard clone + replay grid own the photoTips + tipColors pair fresh); UAT APPROVED (artist) 2026-12-30 (10/10 rows) — closes the dab-brush chain 261230-jsj (superseded) + 261230-llr (12/12) + 261230-mz4 (10/10). Previous: Studio script delete with a Rail — quick 261230-gft: deleting a Script referenced by Rails works for both choices (base64 bytes transport via toTransportPayload + Rust canonical_records media branch; root-app portaled centered confirmation overlay, z-index 72); committed-restart recovery law (Studio realm launch identity seeded from launchContextRef + the settled context, Rust scriptLibraryAuthority serde round-trip, recovery gate before the hydration pin, content-revision target equality under acceptPresentationDrift); post-settle document sync to the main realm so Play Script stages the fresh revision; skill efx-studio-script-transactions; UAT APPROVED (artist) 2026-12-30 (4/4 rows + follow-up rounds 1-5). Previous: Studio double cursor preview — quick 261230-fum: a second concentric 30% gray (#4d4d4d) cursor ring behind the white brush-size ring draws the full-pressure reach (Brush size + Max size) in the dual-band Brush context (tool 'brush' + SURFACE_BRISTLE_RESPONSE_IDS tip); aquarellePressureRingFor / AquarellePressureRing; strict-larger null gate (Max size 0 / unknown height / full pen pressure); UAT APPROVED (artist) 2026-12-30 (7/7 rows). Previous: Studio modal positions — quick 261230-fe1: Photo Reference + Document sound floating cards first-open beside the canvas action stack, vertically centred in the canvas region (shared rightCanvasCenterSeatOffset law; UAT round 1 revised from the window-centred seat); opening either modal closes the other from every entry point (openReferenceDialog clears audioModalTarget; openAudioModal closes the reference via closeReferenceDialog); UAT APPROVED (artist) 2026-12-30 (7/7 rows). Previous: Auto-color dropdown follow-up — quick 261230-7c0: one-background Auto-color menu (accordions card is the single surface), FG-thumb trigger (canvas action-stack seat removed; BG keeps its mini picker), right-sidebar Color-tab sub-tab variant (Solid color | Auto color | Photo reveal | Photo spray) with the mode glyph+label in the parent tab; UAT APPROVED (artist) 2026-12-30 (7/7 rows) after 7 live-UAT follow-up rounds (cee553d22..b8f40e405 — labelled text sub-tabs, R cycle Solid color -> Auto color -> Photo reveal -> Photo spray, tab chrome #b0b0b0, flat borderless sub-tabs with orange selected label, strip 18 px / tab 20 px). Previous: Auto-color popup accordions — quick 261229-srh: 3-tab strip -> four Photo-Reference-style accordions (Color | Auto color | Photo reveal | Photo spray) + first Color accordion with the mini palette (MiniColorPickerBody); opening an accordion activates its mode; UAT APPROVED (artist) 2026-12-30 (7/7 rows). Previous: Photo spray/reveal follow-up — quick 261229-orb UAT APPROVED (artist) 2026-12-29 (8/8 rows) + same-UAT follow-up fixes orb-2 (5577105ae — legible 3-tab icons, Medium print composites over paint, spray Cmd plain print) and photo opacity = brush opacity (5a4918fc2); Photo spray follow-up — quick 261229-m9x UAT APPROVED (artist) 2026-12-29 (8/8 rows); Medium photo tips UAT APPROVED (artist) 2026-12-29 — quick 261229-fu7 (7/7 rows); roto capture guard textureRotation fix 939da0444; Photo reveal opacity override UAT APPROVED (artist) 2026-12-28 — quick 261228-qv5 (12/12 rows)"
state_head: 831ba3f9a6e80357cbb732ff7c224a5b55b04da6
progress:
  total_phases: 3
  completed_phases: 2
  total_plans: 36
  completed_plans: 36
milestone_name: Image Projection (Reference Overlay) & Megascans Decals (PATCH)
---

# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-12-17 after Phase 66 completed)

**Core value:** Users can import key photographs, arrange them into timed sequences with FX layers, preview in real-time, and export as PNG image sequences — the complete stop-motion-to-cinema pipeline must work end-to-end.
**Current focus:** Phase 67 — Relief, Grain & Light Response

## Current Position

Phase: 67 (Relief, Grain & Light Response) — EXECUTING
Plan: 11 of 11
Status: Phase complete — ready for verification
Last activity: 2027-01-01 - Completed quick task 270101-kz9: Medium relief crest light — additive crestLift on the surface arm (studyShadeC − 1) × RELIEF_CREST_GAIN 4.0, bounded at paper white; relief-crest probe + baseline + compare invariant; skill docs; UAT APPROVED (artist) 2027-01-01 (11/11 rows)


## Performance Metrics

**Velocity:**
- Baseline from the last two milestones: v2.0.1 shipped 10 plans / 248 commits / 3 days; v2.0.0 shipped 26 plans / 1,054 commits / 20 days.
- Full per-plan history lives in `.planning/MILESTONES.md`, the milestone archives, and git.

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 59. Rail Motion Channels & v7 Interface | TBD | - | - |
| 60. Studio Timeline Horizontal Zoom | TBD | - | - |
| 61. Vector Painting Tool | TBD | - | - |
| 62. Painted-Stroke Curve Editing | TBD | - | - |
| 59 | 25 | - | - |
| 60 | 6 | - | - |
| 61 | 31 | - | - |
| 62 | 5 | - | - |
| 63 | 17 | - | - |
| 64 | 31 | - | - |
| 65 | 17 | - | - |
| 66 | 8 | - | - |

*Updated after each plan completion*
**Per-Plan Metrics:**

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 59 P01 | 7min | 2 tasks | 4 files |
| Phase 59 P02 | 12min | 3 tasks | 2 files |
| Phase 59 P03 | 55min | 3 tasks | 9 files |
| Phase 59 P05 | 8min | 3 tasks | 8 files |
| Phase 59 P06 | ~10min | 3 tasks | 2 files |
| Phase 59 P04 | ~6min | 2 tasks | 5 files |
| Phase 59 P07 | 21m | 3 tasks | 15 files |
| Phase 59 P10 | 7min | 2 tasks | 8 files |
| Phase 59 P08 | 3h 50m | 3 tasks | 10 files |
| Phase 59 P11 | 28min | 3 tasks | 8 files |
| Phase 59 P09 | 14 | 2 tasks | 7 files |
| Phase 59 P12 | 33min | 4 tasks | 11 files |
| Phase 59 P13 | 7min | 1 tasks | 10 files |
| Phase 59 P15 | 37min | 4 tasks | 17 files |
| Phase 59 P16 | 17 | 2 tasks | 8 files |
| Phase 59 P14 | 22min | 3 tasks | 6 files |
| Phase 59 P17 | 30min | 2 tasks | 11 files |
| Phase 59 P18 | 2min | 2 tasks | 3 files |
| Phase 59 P21 | 3min | 2 tasks | 4 files |
| Phase 59 P19 | 6min | 3 tasks | 8 files |
| Phase 59 P20 | 13min | 3 tasks | 11 files |
| Phase 59 P22 | 58 | 3 tasks | 9 files |
| Phase 59 P23 | 6 | 2 tasks | 7 files |
| Phase 59 P24 | 6min | 2 tasks | 6 files |
| Phase 59 P25 | 12min | 2 tasks | 4 files |
| Phase 60 P01 | 11min | 3 tasks | 9 files |
| Phase 60 P02 | 6 | 3 tasks | 3 files |
| Phase 60 P03 | 4min | 3 tasks | 9 files |
| Phase 60 P04 | 12min | 3 tasks | 12 files |
| Phase 60 P05 | 9min | 3 tasks | 6 files |
| Phase 60 P06 | 3 | 3 tasks | 1 files |
| Phase 61 P01 | 19min | 3 tasks | 4 files |
| Phase 61 P02 | 3min | 3 tasks | 3 files |
| Phase 61 P08 | 9min | 3 tasks | 11 files |
| Phase 61 P03 | 6min | 3 tasks | 7 files |
| Phase 61 P04 | 14 | 3 tasks | 6 files |
| Phase 61 P05 | 7min | 3 tasks | 4 files |
| Phase 61 P06 | 3min | 2 tasks | 3 files |
| Phase 61 P07 | 23 | 3 tasks | 28 files |
| Phase 61 P09 | 10min | 3 tasks | 6 files |
| Phase 61 P10 | 16min | 3 tasks | 12 files |
| Phase 61 P13 | 15 | 3 tasks | 13 files |
| Phase 61 P11 | 13 | 3 tasks | 6 files |
| Phase 61 P12 | 17min | 3 tasks | 10 files |
| Phase 61 P14 | 7min | 3 tasks | 2 files |
| Phase 61 P15 | 6min | 2 tasks | 5 files |
| Phase 61 P16 | 7min | 2 tasks | 4 files |
| Phase 61 P17 | 5min | 2 tasks | 8 files |
| Phase 61 P18 | 6min | 2 tasks | 6 files |
| Phase 61 P19 | 9min | 2 tasks | 6 files |
| Phase 61 P20 | 5 | 2 tasks | 2 files |
| Phase 61 P21 | 6 | 2 tasks | 6 files |
| Phase 61 P23 | 3 min | 2 tasks | 2 files |
| Phase 61 P24 | 8 min | 2 tasks | 8 files |
| Phase 61 P22 | 4min | 2 tasks | 4 files |
| Phase 61 P26 | 7 min | 3 tasks | 2 files |
| Phase 61 P25 | 9 min | 3 tasks | 7 files |
| Phase 61 P27 | 7 min | 3 tasks | 8 files |
| Phase 61 P28 | 3 min | 2 tasks | 2 files |
| Phase 61 P29 | 7 min | 3 tasks | 3 files |
| Phase 61 P30 | 10 | 2 tasks | 15 files |
| Phase 61 P31 | 11min | 3 tasks | 10 files |
| Phase 62 P01 | 22min | 3 tasks | 10 files |
| Phase 62 P02 | 16min | 3 tasks | 13 files |
| Phase 62 P03 | 10min | 3 tasks | 6 files |
| Phase 62 P05 | 6min | 3 tasks | 8 files |
| Phase 62 P04 | 9 | 3 tasks | 9 files |
| Phase 63 P01 | 5 min | 3 tasks | 7 files |
| Phase 63 P02 | 8min | 3 tasks | 7 files |
| Phase 63 P03 | 4min | 2 tasks | 7 files |
| Phase 63 P09 | 3min | 2 tasks | 2 files |
| Phase 63 P04 | 11min | 2 tasks | 16 files |
| Phase 63 P05 | 71min | 3 tasks | 15 files |
| Phase 63 P06 | 49 | 3 tasks | 8 files |
| Phase 63 P07 | 18 | 3 tasks | 9 files |
| Phase 63 P08 | 8 | 2 tasks | 6 files |
| Phase 63 P10 | 6min | 3 tasks | 5 files |
| Phase 63 P13 | 3 min | 2 tasks | 3 files |
| Phase 63 P14 | 3 min | 2 tasks | 1 files |
| Phase 63 P11 | 29min | 2 tasks | 4 files |
| Phase 63 P12 | 8min | 2 tasks | 4 files |
| Phase 63 P15 | 9min | 3 tasks | 6 files |
| Phase 63 P63-16 | 11 | 2 tasks | 4 files |
| Phase 63 P17 | 4min | 2 tasks | 4 files |
| Phase 64 P01 | 7min | 3 tasks | 11 files |
| Phase 64 P02 | 14min | 3 tasks | 10 files |
| Phase 64 P03 | 11 | 3 tasks | 6 files |
| Phase 64 P11 | 9 | 2 tasks | 8 files |
| Phase 64 P04 | ~1h 12m | 3 tasks | 10 files |
| Phase 64 P06 | ~11m | 3 tasks | 11 files |
| Phase 64 P12 | 7 | 2 tasks | 2 files |
| Phase 64 P05 | 6 | 3 tasks | 8 files |
| Phase 64 P08 | 7m | 2 tasks | 9 files |
| Phase 64 P07 | ~2h10m | 2 tasks | 13 files |
| Phase 64 P10 | 6min14s | 3 tasks | 9 files |
| Phase 64 P09 | 1h 49m | 2 tasks | 7 files |
| Phase 64 P13 | 6min21s | 2 tasks | 8 files |
| Phase 64 P17 | 32min | 3 tasks | 10 files |
| Phase 64 P14 | 12min51s | 3 tasks | 13 files |
| Phase 64 P15 | 10min | 3 tasks | 14 files |
| Phase 64 P16 | 16 | 3 tasks | 9 files |
| Phase 64 P18 | 48min | 2 tasks | 9 files |
| Phase 64 P20 | 41min | 3 tasks | 17 files |
| Phase 64 P64-19 | 12min | 2 tasks | 10 files |
| Phase 64 P21 | 13min | 3 tasks | 20 files |
| Phase 64 P22 | 13min | 3 tasks | 18 files |
| Phase 64 P23 | 26min | 3 tasks | 13 files |
| Phase 64 P24 | 14min | 3 tasks | 22 files |
| Phase 64 P25 | 8min | 2 tasks | 2 files |
| Phase 64 P26 | 6 | 3 tasks | 9 files |
| Phase 64 P27 | 3 min | 2 tasks | 4 files |
| Phase 64 P28 | 5min | 2 tasks | 6 files |
| Phase 64 P29 | 24min | 3 tasks | 4 files |
| Phase 64 P30 | 3 min | 2 tasks | 5 files |
| Phase 261210-rfv P01 | 14 | 3 tasks | 29 files |
| Phase 65 P01 | 7 min | 1 tasks | 9 files |
| Phase 65 P02 | 32 min | 3 tasks | 5 files |
| Phase 65 P05 | 10min | 2 tasks | 6 files |
| Phase 65 P07 | 6min | 2 tasks | 8 files |
| Phase 65 P06 | 9min | 3 tasks | 9 files |
| Phase 65 P03 | 8min | 3 tasks | 4 files |
| Phase 65 P04 | 8min | 2 tasks | 8 files |
| Phase 65 P08 | 7min | 2 tasks | 1 files |
| Phase 65 P10 | 6min | 2 tasks | 7 files |
| Phase 65 P09 | 3min | 2 tasks | 3 files |
| Phase 65 P11 | 8min | 2 tasks | 1 files |
| Phase 65 P12 | 9min | 2 tasks | 7 files |
| Phase 65 P13 | 5min | 2 tasks | 2 files |
| Phase 65 P14 | 3min | 1 tasks | 4 files |
| Phase 65 P15 | 18min | 3 tasks | 13 files |
| Phase 65 P16 | 9min | 2 tasks | 2 files |
| Phase 65 P17 | 13min | 1 tasks | 1 files |
| Phase 66 P01 | 10min | 1 tasks | 8 files |
| Phase 66 P02 | 6min | 2 tasks | 7 files |
| Phase 66 P04 | 2 min | 1 tasks | 2 files |
| Phase 66 P03 | 9 | 3 tasks | 6 files |
| Phase 66 P05 | 5 min | 2 tasks | 4 files |
| Phase 66 P06 | 3 min | 2 tasks | 6 files |
| Phase 66 P07 | 3 min | 2 tasks | 6 files |
| Phase 66 P08 | 5 min | 3 tasks | 6 files |
| Phase 67 P01 | 7 min | 2 tasks | 7 files |
| Phase 67 P02 | 6 min | 2 tasks | 7 files |
| Phase 67 P03 | 5 min | 3 tasks | 8 files |
| Phase 67 P08 | 2 min | 2 tasks | 8 files |
| Phase 67 P09 | 1 min | 2 tasks | 8 files |
| Phase 67 P10 | 2 min | 3 tasks | 6 files |
| Phase 67 P11 | 3 min | 2 tasks | 8 files |
| Phase 67 P04 | 4 min | 2 tasks | 4 files |
| Phase 67 P05 | 3 min | 2 tasks | 5 files |
| Phase 67 P06 | 6 min | 2 tasks | 6 files |
| Phase 67 P07 | 5 min | 2 tasks | 8 files |

## Accumulated Context

### Decisions

Full log: PROJECT.md Key Decisions. Locked for v2.1.0:
- Motion attaches to ANY rail — Standard, Motion, Static, Reveal, and bare Key Rails — with no cycle value, no conversion, no gating; the durable identity mechanism is Phase 59 planning work.
- Channels: Position (grouped or split X/Y), Scale, Rotation, Opacity — Scale ships despite its absence from the v7 mockup.
- One evaluator; user-facing curves are Hold plus an eased/smoothed interpolation. No B-spline on motion channels.
- The new persisted field is not named `motion`; `PhysicPaintRotoScriptMotionSettings` is a different system and stays unmerged.
- Phase order is fixed: 59 motion → 60 zoom (same pitch expressions) → 61 vector (spike-gated) → 62 painted-stroke curves.
- [Phase 59]: railKind term mirrored in Rust at the TS ordinal; shared frozen golden fixture is the cross-language authority
- [Phase 59]: canonical_physical_source extracted (pure) so a term-order regression names the term, not an opaque hash
- [Phase 59]: rail-motions ordinal reserved between loops and incoming-breaks; not emitted until Phase 59's motion encoder
- [Phase 59]: Rail motion model lives in railMotionModel.ts with module-local guards (no import of physicsPaintRotoPhysicalModel.ts) so 59-03 can import it without a cycle
- [Phase 59]: set-key carries an optional pairedValue for grouped Position inserts; absent, the sibling axis step-holds its outgoing value (D-12)
- [Phase 59]: Grouped Position edits always address both axes: add/remove applies to the pair, and removing a Position key removes that frame from both axes
- [Phase 59]: railMotions is optional on the physical document (16 legacy fixtures omit it); the parser always emits the frozen empty collection at runtime
- [Phase 59]: All seven store revision sites now route through _buildRotoPhysicalRevisionFor (grep count 7 -> 1); the rail-motions canonical term is conditional, so untouched documents keep revision physical-404-c22673ae
- [Phase 59]: Carrier tests share ONE EFX_BASE document because createEfxPaintDocument mints random ids per call; the save/reopen pin uses registerDocument + hydrateRuntimeFromDocument
- [Phase 59]: Rail-motion evaluator is the ONE interpolation authority: every consumer imports evaluateRailMotionChannel and the lane builder samples through it; wiggle is a stateless FNV-1a seeded function of (railId, channel, key frame, evaluated frame).
- [Phase 59]: The evaluator imports the pure TIMELINE_GEOMETRY design-token data module for the 18px pitch (Task 3 single-source rule) instead of a literal; the plan's 'no view imports' wording is superseded and recorded as a deviation.
- [Phase 59]: Rail identity is durable railId only: Loop Clips bind by loopId (no mint), bare Key Rails mint a UUID, anchorKeyId is a recovery hint; the single anchor-based first-bind lookup is confined to assignRailMotionRailViews and orphans are retained, never rebound.
- [Phase 59]: Gate B transitions are pure collection transforms: delete-first-key re-stamps the anchor without rewriting frames, delete-only-key removes the record, split keeps the head railId, merge reports adoptedRailId/droppedRailId, and copy re-key validates the whole plan before cloning and fails closed with null.
- [Phase 64]: The shipped alpha law: committed and exported storage alpha is OPAQUE; the display alpha is the DARKNESS of the visible pigment; coverage lives only in the coverage raster (a probe-only instrument, never an export channel). Probe coverage claims read the coverage raster; the paper-white census reads the engine-cleared pigment alpha (review CR-02).
- [Phase 64]: Body is bag-only (no UI row) and the acrylic law plans 64-32..64-38 are deferred by the 2026-11-22 artist ruling — their only mandate was UAT rows 11-14, which were never authoritative. Do not change the acrylic render/Feather/Pickup/Body/anti-aliasing against those rows.
- [Phase 64]: Authoritative UAT 14/14 pass (2026-11-22); security 136/136 threats closed; verification 206/206 must-haves (31 plans). The deferred plans live in `phases/64-medium-engine/deferred/`.
- [Phase 59]: Rust canonical_rail_motions mirrors the TypeScript byte format at the reserved ordinal; a present non-array railMotions fails closed instead of being silently skipped
- [Phase 59]: The rail-motion fixture entries were appended from the TypeScript authority after the Rust encoder landed; the three 59-01 expected literals did not move and rail-motion-empty is byte-identical to untouched
- [Phase 59]: The rail-motions ordinal is asserted on the Rust-computed source, so a wrong-branch insertion fails even if the fixture were regenerated
- [Phase 59]: Render-source contentRevision field carries the raster revision; the structural entry and getRotoPhysicalContentRevision stay canonical
- [Phase 59]: Coordinator stages rail motion like loop clips (replay target else launch read) and hashes it into stagedRevision, the deferred document and the payload
- [Phase 60]: One session pitch authority (`physicsPaintTimelineZoom.ts`) owns pitch/cellWidth/cellGap/ruler step/anchoring; every consumer reads it, and a fail-closed source audit forbids a local `x 18`
- [Phase 60]: The anchored scroll write is deferred one frame — the browser clamps `scrollLeft` against the pre-render width, so a same-task write loses the anchor near the right edge
- [Phase 60]: Cell widths ride the `--timeline-cell-width` custom property (scroller publishes it) so cells, ruler offsets, the in-between dash and the current-frame marker all scale from one value
- [Phase 60]: Zoom density is a UI preference remembered per paint layer in localStorage (the Studio webview is destroyed on close), LRU-capped at 64 layers; it never enters the document
- [Phase 59]: Requirements MOTN-01/02/12/REL-03 left pending per the 59-01/02/03/06 precedent; 59-08/59-12 and live UAT close them
- [Phase 59]: Motion lanes fold five model channels into four fixed display lanes; grouped Position exposes the first present axis's shared frames as ONE key set (three shared frames -> three dots and a 3-key header, never six)
- [Phase 59]: Key dots are centred on the frame column (left = frame x cellPitch + (cellWidth - keySize)/2 = +5) per SPECS §2; the plan's 'at frame x cellPitch' is the column anchor, not the literal left edge
- [Phase 59]: TIMELINE_MOTION is a separate token block (motion cell 16x18x3 vs drawing 16x22x3); TIMELINE_GEOMETRY stays untouched so the 59-05 evaluator defaults keep their contract
- [Phase 59]: resolveMotionBlockOutlineRect keeps the documented (rowTop,rowHeight,laneCount) signature: width '100%', height = row + lanes x 18 + 2px postBlockGap, null at laneCount 0; the outline component accepts an optional lineColor for the 59-11 host
- [Phase 59]: The keyless add-channel menu derives from the same display projection and emits position-x for Position so the 59-02 reducer seeds both axes atomically; MOTN-04/MUI-02/MUI-03 stay pending until 59-11 hosts the lanes and live UAT closes them
- [Phase 59]: Rail transform is applied once at the compositor through one shared draw helper used by both draw sites; a second application path is forbidden.
- [Phase 59]: Pivot memo keys on the raster (pixel-identity) revision, so a motion-only edit never re-measures key ink bounds.
- [Phase 59]: The flattened key motion: term carries the collection revision only, emitted when non-empty, so motion-free keys stay byte-identical.
- [Phase 59]: Pixel-array canvas APIs stay out of the store (P4(c)); the bounded alpha scan lives in railMotionInkScan.ts and the store resolves and delegates.
- [Phase 59]: Chevron lives in the header cell; only the ACTIVE track's rail is selectable, so only its header receives the selected rail identity
- [Phase 59]: One measured layout (31px rail row + 18px per display lane + 2px gap) is consumed by content height, header spacers and the reorder index; the active lane hosts the extracted TimelineMotionBlock
- [Phase 59]: 59-09 REL-04: fractional flattened frames compose content at Math.floor(frame) while the rail transform samples the unfloored frame; fractional deliveries bypass the flattened memo and share the integer per-track raster memo
- [Phase 59]: 59-09 MOTN-08: transform parity is asserted against evaluateRailMotion's own output through the test-only getLastAppliedTrackTransforms seam (set after the memo read, cleared with the layer and the store reset)
- [Phase 59]: Motion-key selection lives in a module-scope Preact signal in the timeline-actions hook; no store field was added.
- [Phase 59]: The three selection scopes and their clearing rules live with the rail-set authority; the command layer re-exports them as the one import site.
- [Phase 59]: Hold/Ease/Wiggle are gated by the per-scope command table, so other scopes render no controls rather than disabled ones.
- [Phase 59]: The merge notice is validated in its factory and published through exactly two named writers; the strip reads it only in a leaf component.
- [Phase 59]: Motion-key stepping moves the playhead through the existing synced-frame navigation seam via a deferred ref, not a second navigation path.
- [Phase 59]: Rail-motion Position commits as ONE grouped call via an explicit pairedValue, so the derived sibling can never include outgoing wiggle and overwrite the gesture sample.
- [Phase 59]: The gizmo payload is a computed with a primitive signature used as the canvas-stack memo key, keeping identity-stable deps while re-resolving on motion revisions.
- [Phase 59]: 59-15: reconcile rail motion once in the bridge before stagedRevision and inside store-direct helpers, so motion and undo share one commit
- [Phase 59]: 59-15: paste re-keys from the frozen payload collection via rekeyRailMotionsForCopy with copied source ids, then merges the destination sorted by railId
- [Phase 59]: 59-15: parent paste recompute starts from the pre-edit collection to avoid the child's copies reading as destination collisions
- [Phase 59]: 59-15: merge-drop notice is optional scalar settlement metadata, validated, absent on failure/replay, published after acceptance and dismissed otherwise
- [Phase 59]: 59-15: every accepted edit without a drop dismisses the session slot, so the restoring undo clears the row
- [Phase 59]: 59-16: numeric Motion edits write at the selected key's rail-local frame; the panel stays props-driven with only a ref-held rejection signal.
- [Phase 59]: 59-16: freeEntry + rejection-sequence remount surfaces domain rejections visibly instead of clamping; field and gizmo share writeRailMotionChannelValueAtCursor -> setMotionKeyAtCursor.
- [Phase 59]: 59-16: rotation passes through unwrapped; grouped Position edited one axis at a time with the untouched axis seeded from stored key or evaluator.
- [Phase 59]: 59-14: REL-01 freezes the full app/package.json dependency map at the phase-start commit; resolvability alone would let a transitive or dev package through.
- [Phase 59]: 59-14: REL-02 mocks only the IPC/fs boundary so the real parser recomputes the canonical revision; that is what exposed the projectLayerDocument omission (railMotions is now a revision term).
- [Phase 59]: 59-14: Rust acceptance of a motion-bearing revision is proven by the cargo services::script_library gate and the frozen-source parity pin, not by a TS-side bridge mock.
- [Phase 59]: 59-14: the v7 surface contract asserts both token presence and literal absence because a value-only pin cannot see an inlined copy.
- [Phase 59]: 59-14: live rows stay pending; MOTN-06, MOTN-07 and MUI-01..MUI-05 remain Pending in REQUIREMENTS.md until human evidence.
- [Phase 59]: The 59-02 reducer stays the only seed authority: addMotionChannel validates and delegates, and Scale/Opacity seed at 1 (factor/fraction, 1 = 100%) rather than the plan's display-unit 100.
- [Phase 59]: The keyless menu is session state in one signal with exactly two named writers; the expansion toggle calls dismiss instead of assigning, and the menu paints in an absolute channelMenuZIndex-20 overlay so its open height never enters resolveTrackRowLayout.
- [Phase 59]: Rail-set copy builders feed the parser and the revision from the SAME motion collection; the fail-closed parse is the structural proof they agree.
- [Phase 59]: getRotoRailMotions stays optional with the shared empty constant default, so a hook host without the port keeps the exact motion-free payload.
- [Phase 59]: The Studio motion closure mirrors getRotoLoopClips (launch context in scope, studioActiveTrackId() at call time), never a captured id or memo.
- [Phase 59]: 59-21: present means channel existence on record.channels, never key presence at the read frame.
- [Phase 59]: 59-21: an absent channel keeps its projected identity value and unit; only the affordance changes.
- [Phase 59]: 59-21: the panel owns the refusal copy and one section-level note id shared through ariaDescribedBy; the projection stays copy-free.
- [Phase 59]: 59-21: the field onChange returns before commitMotionValue when present is false, so the zero-commit law holds under direct invocation.
- [Phase 59]: Inject the infinite-rail span as a structural resolver: railMotionIdentity.ts gains no import and its no-resolver default stays byte-identical.
- [Phase 59]: Consult the resolver only for repeat === 'infinity' and Math.max it against the fallback, so a wrong answer cannot shorten a view and a missing injection degrades to current behaviour (T-59-55).
- [Phase 59]: Store, row and hook each build the resolver from the store's own memoized resolution context, so the compositor, lane and gizmo share one end.
- [Phase 59]: physicsPaintRotoRailSetCopy.ts keeps the no-resolver default: copy binds a bare Key Rail's railId by anchor and frames a Loop Clip's motion by loopId.
- [Phase 59]: Removal doors return mergedDrop only when a two-sided merge dropped a record, so a clean removal stays deep-equal to { ok: true }.
- [Phase 59]: Undoability is a session companion signal (railMotionMergeNoticeUndoable), not a fourth notice member: PhysicPaintRailMotionMergeNotice is bridge-validated with a closed key set.
- [Phase 59]: A resize that prunes every clip-owned key omits the emptied clip so its loop-bound motion record is dropped in the same transaction.
- [Phase 59]: The reveal bake substitutes the post-replay clip ownership (old span key -> baked key at the same frame) into its next snapshot so adjacent Key Rail motion is never merged away.
- [Phase 59]: Option B: Loop Clip copy members carry their own sourceEntries (cross-track allocation + same-track frame law) instead of a synthetic key-rail carrier; preserves cross-track paste/duplicate/cut/move.
- [Phase 59]: collectRailMotionGroupOwnedKeyIds is the single group-ownership authority consumed by the reconciler, the copy payload builder, copyTrackSelection and the resolver projection.
- [Phase 59]: The add-channel row's disabled state and reason are the availability authority's only: TimelineMotionBlock calls resolveMotionCommandAvailability once and the view renders the sentence verbatim (no local gate, no copied reason).
- [Phase 59]: A disabled add row has no click handler and forces aria-expanded false, and its menu overlay is gated on the authority's enabled, so a stale session identity cannot open an empty menu.
- [Phase 59]: The strip measures the add row from activeMotionLaneCount > 0 alone, matching the block's render predicate; the second keyless derivation in the strip is deleted.
- [Phase 59]: One code-unit comparator (compareCanonicalIds) now owns every canonical sort in the model; it matches Rust's str::cmp for the ASCII id charset, so TS and Rust cannot produce two revisions for one document.
- [Phase 59]: Golden fixture Loop Clips must carry the explicit six-member persisted lifecycle block: the TS encoder resolves it unconditionally while Rust emits it only under syncState, so a lifecycle-less shared entry would diverge on the loops term.
- [Phase 59-rail-motion-channels-v7-interface]: Grouped Position easing/Wiggle fan out through one per-axis helper: the submitted axis gates the command and is edited first, every follower is re-resolved from the previous edit, and no pairedValue is passed so a keyless sibling is seeded by D-12 from its own stepped value (WR-04).
- [Phase 59-rail-motion-channels-v7-interface]: Every rendered motion-lane curve is built with the lane's own { railId } so the drawn wiggle seed is the compositor's seed; the test asserts the two seeds differ before asserting which one rendered (WR-03).
- [Phase 60]: D-12: one render-body metrics read in the strip; lane extent, cells grid, ruler step/tick basis, both rails and playhead derive from the live pitch
- [Phase 60]: D-05/D-08: continuous exponential wheel zoom with one-frame rAF coalescing and epsilon no-op writes; wheel anchors on the cursor, pill/Fit on the playhead centre
- [Phase 60]: D-01/D-04: the zoom pill lives in the always-visible static chrome; percent is display-only and Fit is a one-shot action with no aria-pressed
- [Phase 60]: The registered viewport getter divides by peeked live pitch (60-03's intended end state landed early); the legacy strip constant stays as the 1x drag scaffold until 60-02/60-03 convert
- [Phase 60]: D-12 interaction consumers: pointer handlers peek the 60-01 pitch authority at event time; only the render body subscribes; ghosts use live-pitch one-cell floors
- [Phase 60]: Cross-track drag port receives the pre-scaled framePitch with zoom undefined (Pitfall 6), so the pitch applies exactly once
- [Phase 60]: ZOOM-05 stays open after 60-02: sound stains, open/reveal scroll, rail geometry and the motion-lane insertion line remain for 60-03/04/05
- [Phase 60]: Sound leaves subscribe to the metrics in their own bodies while the live band preview peeks at event time; the strip body gains no zoom read for them
- [Phase 60]: Open-frame and reveal positioning peek the live pitch inside their effect bodies and keep dependency arrays byte-identical to HEAD (Pitfall 13)
- [Phase 60]: frameGap is an optional parameter defaulting to TIMELINE_GEOMETRY.cellGap at every new seam; the strip always passes timelineMetrics.cellGap to both rails
- [Phase 60]: ROTO_CELL_WIDTH_PX is retired from the strip; RULER_STEP remains the ruler's no-subdivide floor
- [Phase 60]: framePitch/frameGap stay required with no default in the lane, drag leaf, block and row so TypeScript enumerates every consumer
- [Phase 60]: The outline resolver keeps optional cellPitch/cellGap defaulting to the base tokens, preserving existing callers while the block forwards live values
- [Phase 60]: The key-drag leaf reads laneProps.framePitch through the existing latestRef and adds no hook or subscription
- [Phase 60]: Pre-existing exact-count source pins were repointed to >= 2 when three legitimate pitch consumers joined, not deleted
- [Phase 60]: ZOOM-05 is executable: timelineZoomAuthorityAudit scans view/ and hooks/, permits exactly two owners, and fails on a third allowlist entry
- [Phase 60]: The audit runs every rule on comment-stripped code and proves each against a seeded positive plus a comment-only negative
- [Phase 60]: Every named consumer has a presence block with exact counts where enumerable (five strip pitch/gap sites); the wave-4 >= 2 pins returned to toBe(5)
- [Phase 60]: The ruler-scrub cellWidthPx is required with no fallback; the strip passes timelineZoom.metrics.peek().pitch at event time
- [Phase 60]: Expected values live only in the frozen five-level table; helpers produce actual values only, so the implementation is never its own oracle
- [Phase 60]: toBe for exactly-pinned values; toBeCloseTo(...,10) only on the documented non-exact audio range; wheel factors compare against Math.exp
- [Phase 60]: Scroll-to-frame has no helper: the matrix restates the centring law and (frame+1)x pitch guard as a literal local predicate, cross-linked to 60-03's source pin
- [Phase 60]: Store block resets scale in beforeEach and unregisters the port before and after every test
- [Phase 60]: Selection/paste compare frame indices; their pixel surface is the rail/ghost geometry already pinned by 60-02 task 3, recorded in the header instead of a fabricated row
- [Phase 60]: 13-row edge-probe table is literal data with exact-length, exact-id and non-empty-owner assertions, both unclassified rows owned
- [Phase 61]: Seam strategy is payload-extension with replay density 4x: measured seam step 0px at 4x vs 4.141px for segment runs, settling at the 0.5px improvement law.
- [Phase 61]: Reference stroke count is 10 at 1920x1080: 50 strokes cost 4035.6ms against the 33ms responsiveness budget.
- [Phase 61]: Width channel is scriptFactor on sizeMult, measured 1.75x (12px->21px radius) against the 1.7x gate; the scriptBegin scriptScale clamp measures 1.0x and is C-03 evidence only.
- [Phase 61]: Vector auto handles are (n·P ∓ Δ)/n with n = 6 interior and n = 3 at the endpoints — one rounding per handle pins the golden rationals (4/6, 8/6) and keeps hydrate re-derivation bit-identical
- [Phase 61]: anchorWidthAt reads an absent factor as the default 1 at that anchor's own station, so interpolation, the hold-at-ends law and D-10's sparse storage are one definition
- [Phase 61]: The determinism contract scans src/vector with a zero-file guard naming spine.ts; spine.ts imports nothing, so REL-01 and the engine-1 direction pins are untouched
- [Phase 61]: The vector pen is a host tool: vectorPathSession signals live outside AquarelleTool, paint tool presses clear the pen at the two input seams (rail onClick, Studio handleSelectAquarelleTool) to avoid an aquarelleRecordState -> vectorPathSession -> aquarelleStrokeSelection import cycle.
- [Phase 61]: WatercolorRail is exported for the plain .test.ts vnode walk because vitest collects only src/**/*.test.ts; the pen also joins the one-active-surface law (!penActive) in the paint row.
- [Phase 61]: 61-03: the vector path rides the existing opaque engine block (anchors + renderMode), so the host generic contract is untouched and the host still never reads P.
- [Phase 61]: 61-03: conditional spreads in toStudioStroke keep the nine pre-vector engine keys literally identical and add exactly one key for a mode-only stroke (D-14 independence).
- [Phase 61]: 61-03: anchorsEqual treats a difference of exactly 1e-9 as unequal (|a-b| < 1e-9 means equal); vectorPathsEqual resolves an absent mode to watercolour.
- [Phase 61]: 61-03: projectVectorPath drops a width key equal to ANCHOR_WIDTH_DEFAULT and never clamps a non-default factor (1.8 and 0.3 pass through), order-preserving and non-mutating (D-10).
- [Phase 61]: 61-03: codec validation lives in isStrokeShape and canonicalisation in cloneStrokeForWire; AQUARELLE_SCHEMA_VERSION stays 1 because the two fields are optional additions whose absence is the documented state.
- [Phase 61]: The per-sample width factor rides the queued sample (Sample.w + Stroke.widthFrom/widthTo); the plan's artifacts-table row 'private scriptWidth' is deliberately not implemented because a mutable engine field would stamp late samples with a later neighbour's width (T-61-13 pin asserts the identifier never appears).
- [Phase 61]: sizeMult(widthFactor) multiplies the existing footprint beside the unchanged 'this.scripting ? this.scriptScale : 1' term; the scriptScale clamp assignment stays character-for-character and appears exactly once (Engine.ts:866).
- [Phase 61]: resolveStrokeWidthFactors derives one Float32Array per active stroke at activation (applyStroke/renderAllStrokes/renderPartialStrokes) and feeds it by active.index; null means the feed passes the literal 1 and the uniform path deposits byte-identically.
- [Phase 61]: The width probe paints at canonical size 32 (engine scale 1.0): at 12px the widest-row radius is paper-grain-limited (observed 1.6-1.75) and cannot discriminate the 1.7 gate; 32px measures 35px->60px = 1.714 deterministically, while the committed phase-evidence digests stay 2058d0c6.
- [Phase 61]: AQTL v2 costs a hand-painted stroke one u8 vector-flags byte (version keeps its u16 width); the plan's '+2' prose double-counted the version bump, the layout table fixes 1
- [Phase 61]: Anchor scalars are f32: fixtures use Math.fround(1.8) with exact deep equality plus a 1e-6 tolerance check; absent optional keys are never materialised on decode
- [Phase 61]: Restore seeds anchors/renderMode only when the payload carried them; a malformed anchor list omits the path for its event instead of aborting the restore
- [Phase 61]: 61-06: the vector anchor/path shapes are declared in both languages, and the field contract test is the definition of done — not a follow-up review step
- [Phase 61]: 61-06: the Rust in-handle is in_ + #[serde(rename = "in")] because the contract parser reads pub <ident>: and a raw identifier would be silently invisible
- [Phase 61]: 61-06: ALLOWED_ONE_LANGUAGE is snapshotted literally in the test, so allowlisting a new field is a deliberate edit rather than silent growth
- [Phase 61]: 61-06: Rust anchor scalars are f32 to mirror the AQTL v2 wire, while the neighbouring declaration-only structs stay f64
- [Phase 61]: 61-07: the render mode is explicit stroke data (Stroke.renderMode; scriptBegin argument wins, interactive seeds from the brush) and is never inferred from a parameter value.
- [Phase 61]: 61-07: the ribbon branch sits inside the existing stamp path with the seven wet globals as independent weights; the preset keeps neutral brush-side multipliers so a raised global still reaches the deposit (D-13).
- [Phase 61]: 61-07: the record-time stamp writes renderMode only when non-default, so a plain hand-painted stroke keeps its pre-phase key set; the eraser popover filters render-mode presets through one pure helper.
- [Phase 61]: 61-09: The width envelope draws only for a non-uniform profile (D-10), with VECTOR_ENVELOPE_BASE_UV = 0.02 x sheet height as display-only base half-width; baked thickness stays the brush radius.
- [Phase 61]: 61-09: renderMode resolves from resolveRenderModeForBrushId(aquarelleBrushForActiveTool().brushId) at finish time so the commit can never disagree with the recorded brush.
- [Phase 61]: 61-09: Stroke assembly is the pure buildVectorStroke(commit, source); AquarelleCanvasLayer supplies live values and forwards once to the existing onStrokeEnd seam (one revision bump).
- [Phase 61]: 61-09: Recorded vector paths stay visible with root pointerEvents none while the pen is released; the window key listener binds only while the pen is active.
- [Phase 61]: 61-09: Preact onDblClick (real dblclick) finishes the path; a real double-click's second pointerdown is absorbed by the adjacency refusal, so no duplicate anchor is appended.
- [Phase 61]: 61-10: Alt is read per pointermove so the handle-coupling break applies mid-drag; each move recomputes from anchorsAtStart.
- [Phase 61]: 61-10: A spine click is a completed insert gesture at pointerdown (insert, select, ONE onPathEdit), not a drag state.
- [Phase 61]: 61-10: mapAnchorList returns undefined for an absent list and maps only stored handles, so hand-painted strokes gain no anchors key and auto anchors no invented handles.
- [Phase 61]: 61-10: Translate/transform rebuild the payload entry's engine.anchors from the same mapped list, so the payload never carries a stale path (T-61-34).
- [Phase 61]: 61-10: The Studio path-edit handler publishes the fixed rejection line only for a missing/unreadable path; a readable-path null (in-flight or unchanged) publishes nothing.
- [Phase 61]: 61-10: Geometry edits never re-roll the paint seed — beginAquarellePathEdit omits bumpAquarellePaintSeedSalts.
- [Phase 61]: Wireframe generalises Draft: ON forces Draft on before the latch flips; OFF clears only the latch and joins the ONE settleDraftScript promise, single-flight (61-13).
- [Phase 61]: Wireframe construction geometry is read-only: VectorPathOverlay draws envelope/spine/rungs/anchors/handles, ScriptStrokeOverlay draws hand-painted bands via buildStrokeBand and skips recorded vector strokes (61-13).
- [Phase 61]: Gated controls state their reason in title; the Draft switch stays ON and inert because the latch owns the only exit; E7 overflow remains a flagged assumption at the Wave 0 count (61-13).
- [Phase 61]: The path-edit gate reads vector-ness through ONE bundle member (readVectorAnchors): the dialog never touches the record store, and the same read feeds the gate, the width reading and the px readout.
- [Phase 61]: A closed gate or a close both request exitPathEdit through the shipped lifecycle effect; the render body only sets a plain module marker, so no signal is written during render and the sheet keeps exactly two effects.
- [Phase 61]: The Anchor width factor is a per-anchor multiplier, not an appearance param: the block mounts as the Size row's sibling and never enters WATERCOLOR_SETTINGS_FIELDS or readNumericField/buildAppearancePatch.
- [Phase 61]: Render mode is a stroke property: the batch mutator reads no anchors, so a malformed anchor list never refuses a mode change and no write creates, drops, copies or normalises an anchor list (D-12/D-14).
- [Phase 61]: An unknown render mode refuses the whole batch through strict isAquarelleRenderMode membership instead of coercing to the watercolor default; an absent mode still counts as already-watercolor so no pre-phase stroke gains a key.
- [Phase 61]: The ribbon preset pick runs its wet-globals law BEFORE selectAquarelleTip's identity early-return: snapshot the seven values only when the memory is empty, zero them in ONE aquarelleParams write, and restore plus clear on any later non-ribbon pick.
- [Phase 61]: The Advanced wet-globals disclosure is a ref-held local dialog signal written only from its click handler (no third useEffect) and mounts only for a simple-ribbon selection, so watercolor mode keeps today's Paint tab.
- [Phase 61]: 61-14 test-only close-out: task.is-behavior-adding=false, so the behavioural TDD gate does not apply and no feat commit was fabricated.
- [Phase 61]: 61-14 reopen parity runs through restoreAquarelleRecordTimeline, and the cache case reuses ONE document because createEfxPaintDocument mints fresh ids per call.
- [Phase 61]: The vector re-bake sequence clears its in-flight latch before the terminal callbacks, so a failed path edit can restore its pre-edit snapshot without being refused by its own latch.
- [Phase 61]: commitAquarelleVectorPathEdit reads draftMode/wireframeMode only after ensureAquarelleDurableBaseRef resolves and only via .peek(); Draft or wireframe defers the engine re-render and marks the pixels dirty.
- [Phase 61]: A Script-Off vector draw is refused before the ledger allocates and without a sheet reset; an accepted draw tails exactly one bakeAquarelleVectorCommit() after the record and the lift erase.
- [Phase 61]: The pointer capture releases AFTER the commit decision, never in a finally: a capture release must not be able to swallow an edit
- [Phase 61]: isTextEntryTarget is a new DOM-free leaf rather than a refactor of the Studio's isPhysicsPaintShortcutTarget, so the overlay stays callable from a node-environment test
- [Phase 61]: The two false history-entry titles are renamed, not deleted: the assertions keep proving one edit snapshot per gesture and one undo
- [Phase 61]: 61-17: the pen, path-edit and anchor-selection latches moved to the dependency-free vectorPathLatches leaf and are re-exported by vectorPathSession (signal identity pinned), so the Select and picker choke points import the leaf without an evaluation cycle.
- [Phase 61]: 61-17: Select and picker entry release the vector pen and close any path edit (entry edge only, never the exit edge); Select entry is refused outright while the wireframe view is on (D-16).
- [Phase 61]: Wireframe refusal mirrors the dirty-pixel refusal in the one setDraftMode guard; the ON edge is untouched
- [Phase 61]: The settle guard publishes only the message and error status, never setLastError nor an owned refusal: a refusal is not a failed apply
- [Phase 61]: WIREFRAME_SETTLE_REFUSED_MESSAGE is owned by the edition leaf and imported at the end of the Studio block to keep the shipped 61-13 exact import pin byte-unchanged
- [Phase 61]: 61-19: resolveAnchorWidthTarget fails closed on a selection/edit mismatch, an absent edit, an empty session id or a non-integer id, so the width commit refuses with no write, re-bake or ledger entry
- [Phase 61]: 61-19: the dialog shadows its reading to ANCHOR_WIDTH_EMPTY_READING on a null target instead of adding a second availability boolean, keeping disabled and caption one branch
- [Phase 61]: 61-19: one caption span serves both inert reasons, branching only the child so the testid-before-style ordering and the shipped no-style pin stay true
- [Phase 61]: 61-19: the Studio's width commit routes through the shared commitAquarelleVectorPathEdit, keeping exactly one beginAquarellePathEdit in the file
- [Phase 61]: 61-20: Both ledger record sites live inside commitAquarelleVectorPathEdit (the one writer) — the defer branch records before setDraftPixelsDirty(true), the re-bake onSuccess tail records before setLastError(null) — so delegating vector routes can never double-count; a draw records nothing
- [Phase 61]: 61-20: The commit depends on the stable rotoMoveHistory.recordAquarelleScriptEdit useCallback, never the per-render wrapper (efx-preact-reactivity §4); the failure route restores the snapshot and records nothing
- [Phase 61]: The draw cursor writer is the session's one preview write: compare-then-write, anchors carried by reference, returns whether anything changed — a pointer move can never place or commit an anchor (D-06)
- [Phase 61]: The provisional rubber band reuses sampleVectorPath with the draft anchors plus an auto cursor anchor and renders before the committed spine; the test expects the sampler's own output, never a hand-drawn chord
- [Phase 61]: The capture-phase yield is renamed isKeyboardOwnedTarget over ONE duck-typed ten-token selector; the five shipped text-entry pins were retargeted with unchanged expectations and plain div/canvas targets keep today's keys
- [Phase 61]: The picker guard lives in the ONE computed verdict, not in each consumer — the visor, rail chip and brush-ring gate need no change
- [Phase 61]: isAquarellePickerArmed reads the three signals directly instead of a computed peek, so the dispatch-time probe is never stale (T-61-71)
- [Phase 61]: An Alt arming write is refused during an open path edit; a release always lands so no hold leaks past the edit
- [Phase 61]: The vector terms ride conditional spreads exactly like toStudioStroke, so a hand-painted event keeps its pre-vector key set and an absent vector field stays absent (no anchors: undefined)
- [Phase 61]: +Key copies the script RECORD-ONLY inside the addEmptyKey success continuation: the cloned bytes already equal base-script, so applying would double-paint, and a copy rejection can never reach the shipped add-failure message
- [Phase 61]: One recordAquarelleScriptCopyForFrames seam serves both Duplicate and +Key; the Studio pin asserts exactly one copyAquarelleScriptToFrame call site
- [Phase 61]: G-11: the Anchor width block is extracted into ONE AnchorWidthControl declared after the sheet component; the list view and the Paint tab mount the same stepper, clamp and commit seam
- [Phase 61]: G-11: the list-view mount gate is anchorWidthAvailable && a Size reading of the same ids (anchorWidthListVisible); a multi-selection or anchorless stroke mounts nothing
- [Phase 61]: G-11: the selected-anchor ring is a pure render output of a sixth renderPath parameter fed drawn.selected ? selection : []; only the open edit path wears rings and the palette gains no colour
- [Phase 61]: Shift+A refuses up front on wireframeMode before any read or write, then re-checks aquarelleSelectMode after the entry attempt — the entry choke point stays authoritative rather than being duplicated
- [Phase 61]: The WR-02 failure tail re-anchors the attempted side before the revision-authoritative restore, so the routine bumped-revision failure rolls back for real while a foreign mutation still fails closed
- [Phase 61]: The path-edit failure capsule ternaries on the consumed restore result (restoreAquarelleEditSnapshot !== null), keeping the apply error ahead of it — a refused rollback can no longer claim a restore
- [Phase 61]: The WR-03 draw site consumes the bake boolean through .then((baked) => { if (!baked) setDraftPixelsDirty(true); }): a refused in-flight bake arms the ONE stale-sheet invariant and publishes no capsule
- [Phase 61]: Four shipped Studio pins were repointed, never deleted, at the mandated consuming forms (three restore markers + the stroke-end TAIL), preserving every ordering assertion and strengthening the TAIL with the vector-guard and stale-arm pins
- [Phase 61]: The pen tooltip is the Copywriting Contract string verbatim in a module-scope VECTOR_PEN_TOOLTIP constant — the phase's only draw-law teaching surface cannot drift inline again
- [Phase 61]: Under wireframe the Picker is disarmed, not disabled: the wireframe term left disabled={railDisabled}, the shipped title stays, and every depositing control keeps its deactivation reason
- [Phase 61]: Both envelope branches share one band law (color ?? SELECTED_SPINE_COLOR at 0.14/0.07 fill, 3.5/1.5 edge, no strokeOpacity); ENVELOPE_FILL_OPACITY was deleted and handle dots are solid with only the connector translucent
- [Phase 61]: The wireframe-only chrome suppression was deleted outright — bounds box and serial badge render for every non-lift entry, the wireframeOnly binding is gone, and comments cite §6 item 6
- [Phase 61]: The width readout is a declared span with exactly the four BrushResponsePanel properties; both explanation strings are 600 and the italic red Mixed stays the only 400
- [Phase 61]: 61-27: shouldExitPathEdit compares pathEditMutationId !== String(selectedMutationId) — the same string forms resolvePathEditGate.pressed uses — rather than coercing either id
- [Phase 61]: 61-27: the lifecycle effect dependency is the render-body pathEditTargetMismatch boolean, so the effect stays marker-driven and no signal write enters a render body
- [Phase 61]: 61-27: resolvePathEditGate was left target-blind — target awareness on the gate would permanently disable the Edit path button when no edit is open
- [Phase 61]: 61-27: the settle and Anchor width refusals publish through setApplyMessage/setApplyStatus('error')/setLastError but never claim scriptApplyRefusalOwnedRef, so no surface swallows another's message
- [Phase 61]: 61-27: publishRefusal is optional on StrokeSettingsDialogBundle, keeping the shipped silent fallback and the dialog engine-free
- [Phase 61]: 61-27: three shipped pins were repointed, never deleted — the 61-13 Studio import marker and two dialog commit-call literals — preserving every behavioral assertion
- [Phase 61]: The edit-lifetime effect keys on the primitive editMutationId and compares String(drag.mutationId) === editMutationId, covering edit close and retarget with one law; the live-drag early return precedes every clearing step
- [Phase 61]: A start-of-gesture reset runs before the target check in startEditDrag, so a press that hits nothing still ends the previous gesture and the CR-01 phantom-commit path is closed
- [Phase 61]: Target guards in continueEditDrag/finishEditDrag perform no cleanup — the effect owns it — and sit before every preview write and onPathEdit, leaving the T-61-30 clear-before-commit order untouched
- [Phase 61]: G-17 root cause confirmed at the path write: updateAquarellePathInScript carried the stale points through the spread while toStudioStroke projects points into the replay's pts; the write now re-derives the spine from the projected anchors after the idempotency return
- [Phase 61]: Re-derived vector points carry buildVectorStroke's exact six-field stamp (p 1, tx 0, ty 0, tw 0); the overlay points assertion was retargeted to the sampled law, never deleted
- [Phase 61]: 61-30 (G-20): spline is an EVALUATION MODE over the same anchor list, never a third anchor kind and never a rewrite of authored data; an absent curveMode reads bezier so every pre-existing document stays byte-identical, and switching back drops the key
- [Phase 61]: 61-30 scope (user decision at the plan checkpoint): per-stroke curveMode mirroring the shipped per-stroke renderMode in every layer; the document-level variant was rejected and the one-way persistence consequence accepted for projects that use the switch
- [Phase 61]: 61-31: per-stroke curveMode behind an explicit Paint-tab row (never document-level); availability reads vector === true so hand-painted-only selections show no row and mixed selections convert only vector strokes
- [Phase 61]: 61-31: the Studio hydrates curveMode/vector in a SECOND .map() pass so the shipped 61-12 render-mode source pins stay byte-identical
- [Phase 61]: 61-31: the draft always draws DEFAULT_AQUARELLE_CURVE_MODE and the recorded loop draws each stroke's own mode — a spline path never inherits the edit target's mode
- [Phase 61]: 61-31: under Spline wasPromoted is false (promotion returns the list untouched) so a grab-and-release commits nothing; chrome shape follows ownership per 61-UI-SPEC §340-341, including the 61-22 selection ring
- [Phase 61]: Quick 261111-ucf: every brush pick and paint-control release now commits onto the selected paint strokes through one aquarellePaintControls seam (filter 'paint'); the patch carries the POST-pick bag, Reset is one seven-key batch, and lift strokes are never addressed
- [Phase 61]: Quick 261111-wd6: per-vertex colour is a sparse anchor `color?` — absent means the stroke colour, and a colour equal to the stroke colour is stored only when the user set it; RGB is lerped between neighbouring anchors so the wash never steps at a sample boundary
- [Phase 61]: Quick 261111-wd6: per-vertex SIZE stays the shipped anchor width factor relabelled "Vertex size" — no second size channel was introduced, and VEC-04's former "width is the only per-vertex property" law is superseded by explicit user direction
- [Phase 61]: Quick 261111-vg4: Stroke Settings is Geometry | Stack only; the Curve row and the Vertex size control both mount in Geometry while the list view keeps its own Vertex size mount
- [Phase 61]: The simple-ribbon engine and the `renderMode` field were deleted rather than migrated (payload, engine branch, shaders, preset, adapter, probe, AQTL byte, Rust model); the decoder still skips the legacy byte so older scripts load
- [Phase 61]: Vector strokes replay as a mouse stroke with speed owning the pressure at a hand's cadence — a flat synthetic pressure read as a dead stroke beside hand-painted work
- [Phase 261112-lq4-ui-stroke-vector-modal-redesign]: Quick 261112-lq4: Stroke settings is one always-visible List | Geometry | Stack | Curve tab row; List is the watercolor default, Stack stays gated on reorderStroke, Curve on one selected vector stroke, and the active tab is a pure derivation with no write-back (a requested Curve returns after a dip); the list/settings view gate, its ref, marker and model helpers are deleted; the single Vertex size mount, Curve row and Corner row live in Curve; Edit path and Preview stroke size moved to the Draft strip
- [Phase 62]: Painted-stroke conversion reuses the existing updateAquarellePathInScript seam through a new options argument: anchors, absent-key default curveMode and re-derived points land in ONE write, ONE revision bump and ONE ledger entry.
- [Phase 62]: The fit is interpolating, never approximating: Douglas-Peucker on the original samples with tolerance equal to PATH_SAMPLE_STEP_UV, a pi/4 cumulative-turn pass, then a deterministic 40-anchor cap (bounded tolerance doubling, index decimation last).
- [Phase 62]: Every edit seam preserves the recorded sample count (the count IS ticks) and remaps recorded pressure by source arc length with both ends pinned; the draw-time mint is untouched and all-sentinel strokes stay sentinel.
- [Phase 62]: Eligibility resolves the vector arm first via normaliseAquarelleAnchors; anchors present but unreadable fail closed.
- [Phase 62]: Admission reuses the eligibility verdict, so the gate and the ONE writer seam can never disagree.
- [Phase 62]: Entry arms the durable base through the shipped armDraftBase before fitting; a refused arm publishes the fixed refusal and opens nothing.
- [Phase 62]: The dirty exit branch settles once when the user had no wireframe, or keeps the deferred render behind the user's own wireframe (D-14).
- [Phase 62]: resetForStudioOpen closes path edit through exitPathEdit so the reset route reaches the one exit hook.
- [Phase 62]: 62-03: record anchors outrank the armed held fit (recordAnchors ?? heldFitAnchors), so a committed gesture's write is instantly the edit target
- [Phase 62]: 62-03: the held fit draws in resolveAquarelleCurveMode(stroke.curveMode) for BOTH anchor sources; DEFAULT_VECTOR_PATH_CURVE_MODE stays the draw-time mint only
- [Phase 62]: 62-03: the original spine ghost is display chrome over the immutable session snapshot and vanishes with the session (T-62-11 fails closed on non-finite samples)
- [Phase 62]: 62-03: D-09 discriminates on recorded samples (any finite p >= 0), never a persisted flag; the all-sentinel mouse profile keeps the shipped anchor-width envelope as the documented exception
- [Phase 62]: 62-03: renderPath draws ONE envelope ring from drawn.envelopePx ?? projection.envelope, fed by the shipped revision|width|height-keyed buildStrokeBandCached
- [Phase 62]: 62-03: the shipped 61-25 uniform-profile fixture moved to the all-sentinel profile — the ONE profile D-09's exception leaves under D-10's law
- [Phase 62]: D-11: buildRotoRealCacheRevision is the ONE production statement of the real-source identity; all store/remap/persistence sites route through it byte-identically.
- [Phase 62]: The paper cache term stays a verbatim suffix (no separator, no normalization), preserving every shipped persistence key.
- [Phase 62]: CRV-03 edge probes and the D-11 source-only pin are test-only over shipped seams and landed GREEN by construction; no RED was fabricated.
- [Phase 62]: Cancellation is a synchronous predicate re-read at the produce and commit turns (the isStillCurrent precedent): the commit-turn read wins over a successful or rejected apply, and the latch is released in finally before any terminal
- [Phase 62]: Undo during an immediate path-edit bake cancels the token, awaits that exact bake and replays its exact editId with one reanchor retry — never a stack pop, because the cancelled run wrote no ledger entry
- [Phase 62]: The ONE production registerPathEditExitHook registration lives in a dedicated [settleDraftScript] effect beside the mount reset, with a detaching cleanup; the deferred route arms no epoch
- [Phase 62]: UAT: the Studio registers its ONE painted entrance in a latch slot (registerPaintedCurveEntrance); the canvas double-click route fails closed when no host is mounted and never writes a selection it cannot honour
- [Phase 62]: UAT: a pre-conversion fit previews AND stores DEFAULT_VECTOR_PATH_CURVE_MODE (Spline), so what the user sees on entry is the mode the first commit persists
- [Phase 62]: UAT: select-then-move — a press that changes vertex selection is a completed selection gesture (no drag state, no capture, no document write); the drag starts on the next press of an already-selected vertex
- [Phase 62]: UAT: vectorDrawn is stored provenance, not derivable state — codec flag bit 4 carries no payload byte, the `.mce` declares it in both languages, and the Duplicate/+Key copy seam carries it so a copy cannot reclassify a drawn path
- [Phase 62]: UAT: the stroke list filters by category (Vector, Brush/Water/Pen-Vector, plus the four tools) and the Curve tab shows the selected vertices' effective colour read-only — the sidebar picker stays the ONE colour writer
- [Phase 62]: Review round 2 (incremental, base c27dea58b) fixed CR-01 the copy seam dropping vectorDrawn, WR-01 the unguarded entrance promise, WR-02 the AQTL header still documenting only bits 0-3, WR-03 the undeclared `vectorDrawn` in the MCE mirror; 4b26cc5eb
- [Phase 63]: deriveMask fails closed on any length other than 36,864 before allocating; the alpha branch scans first and never consults RGB
- [Phase 63]: normalizeMaskContrast is exported but never called from deriveMask (bake-only by law), pinned by a source-level test
- [Phase 63]: replaceMaskRegistry clears then installs valid entries individually (D-18); resolveMask returns the exact registered array (identity contract)
- [Phase 63]: buildBrushForStroke resolves the registry before the preset lookup; D-08 multipliers apply identically to masked and preset bases (D-21/D-22)
- [Phase 63]: Brush asset stem hashes the stored WebP bytes, not the source mask, so a copy is verifiable without decoding (63-02)
- [Phase 63]: decode_mask_webp gates declared dimensions from the header before decode_rgba; WrongSize and Undecodable are separate rejection labels (63-02)
- [Phase 63]: Batch brush reads degrade per entry to five fixed reasons and never reject the call; save copies the stored WebP bytes without re-encoding (63-02)
- [Phase 63]: brushes/ is a sibling bound-guard branch with its own parser; the frames MEDIA lock is provably not widened (63-02)
- [Phase 63]: Built-in bake is an env-gated vitest authoring step: BAKE_BUILTIN_TIPS=1 runs sips -> BMP parse -> deriveMask -> normalizeMaskContrast and writes builtinTipMasks.generated.ts; the gate unset leaves exactly one named skipped test and performs no IO
- [Phase 63]: builtinTips.ts owns one private D-07 definition list; BUILTIN_TIPS (catalog surface) and BUILTIN_TIP_MASKS (registry surface) derive from it, so ids and labels cannot drift
- [Phase 63]: maskRegistry seeds from BUILTIN_TIP_MASKS at module load and resetMaskRegistry() is replaceMaskRegistry(BUILTIN_TIP_MASKS), so reset restores exactly the three built-ins with the same allocations (D-20)
- [Phase 63]: 63-09: the fresh-profile copy is fs::copy-only (one encode at setup) and the copy is re-validated through read_brush_asset, never trusted because it copied
- [Phase 63]: 63-09: create_project_dir never provisions brushes/ (D-20); pinned by an assertion plus a recorded reason, green-by-construction with no fabricated RED
- [Phase 63]: Engine-boundary mirror: packages/efx-watercolor is built standalone by tsup and cannot import app/src, so pack.ts owns a local brushes/<64 hex>.webp predicate; the app parser at intake and the Rust bound guard remain independent re-validations (T-63-15)
- [Phase 63]: aquarelleBrushCatalog lives in app/src/stores/ rather than PATTERNS.md's component path because both realms import it; recorded as a deliberate relocation in the module header
- [Phase 63]: Brush change token is brush:<relativePath> with the digest as value, so an import always forces its own change entry while a second identical save is an empty change set
- [Phase 63]: 63-05: the cross-realm brush catalog travels as ONE replace-only snapshot (customs + decoded masks + stored WebP + unavailable ids); the Studio receiver pulls on mount so a webview re-booted by a layer switch repopulates without a new import
- [Phase 63]: 63-05: brush imports run only in the main realm; the injected catalog publisher is awaited so the catalog push strictly precedes the correlated result across the Tauri event bus
- [Phase 63]: 63-06: unavailable project tips are the catalog store's one replace-only set; the library renders greyed disabled cards plus exactly one aggregate warning line (D-19).
- [Phase 63]: 63-06: every preview cache (footprint signature, stroke thumb, tipImage tinted canvas) keys on maskGeneration(), so a mask replaced under an unchanged id is never served stale.
- [Phase 63]: 63-06: the import toolbar row decodes in the Studio realm and registers through requestPhysicPaintBrushImport; the library never appends to the catalog itself.
- [Phase 63]: Unavailable brush tips stay LISTED with null digest/mask so the library greys them; only invalid-entry records are unlisted, and invalid-asset-ref records are recovered by dropping the asset member (63-07 / D-18).
- [Phase 63]: The catalog publisher is a store hook (_setBrushCatalogPublisher) installed by the main-realm bridge installer, because physicPaintBridge imports projectStore and a direct import would cycle; every applied open and every reset publishes through it (63-07 / TIP-17).
- [Phase 63]: closeProject bumps the open-request token so an in-flight open cannot apply, hydrate or publish over the closed project (63-07 / T-63-21).
- [Phase 63]: 63-08: the script save leg refuses by name when a custom tip's stored mask bytes are missing from the Studio realm instead of dropping the mask.
- [Phase 63]: 63-08: structurally malformed script carriers (cap, dimensions, base64, mask/asset members) refuse the whole document at parse time; native-decode and registry failures degrade one entry with a named log.
- [Phase 63]: One project-tip admission law: normalizeProjectBrushTip lives in efxPaintBrushSet.ts and is called by both the open loader and the catalog payload producer; isCustomTipWire and its member-key list stay byte-for-byte unchanged, so the senders conform instead of the guard being relaxed.
- [Phase 63]: The built-in-id refusal reads the RAW id before record validation, so a malformed record still logs invalid-entry while a well-formed entry naming one of the three shipped tips logs the named reason builtin-id.
- [Phase 63]: WR-01's stated root cause is refuted on the current tree: physicPaint.ts's decodeBase64OrNull already resolves to its own total base64ToBytes, not webpBytes.ts's throwing converter; the totality pins landed green by construction (63-03 / CRV-03 precedent, no fabricated RED) and the guard-boundary try/catch was applied as defence-in-depth.
- [Phase 63]: buildProjectBrushPack keeps the whole-list fast path; the per-entry walk runs only on refusal, the first entry of a duplicate id wins, each dropped tip is logged by id and class, and null is returned only when nothing survives.
- [Phase 63]: builtinMasksById (id -> exact BUILTIN_TIP_MASKS allocation) is built once at module load and is the single authority for both mask-registry write laws; the reserved set derives from BUILTIN_TIP_MASKS alone and is never widened (WR-05).
- [Phase 63]: replaceMaskRegistry admits a built-in id on IDENTITY, not bytes: an equal-byte copy under wc/builtin-* is logged and skipped, because a copy is not the shipped allocation (T-63-31).
- [Phase 63]: registerMask refuses a reserved id BEFORE the writable check and before any mutation, so a refused registration bumps no generation and the log names the real reason; a refused built-in entry in replace installs nothing and the appliers' built-ins-first prefix preserves the shipped allocations.
- [Phase 63]: 63-14: BRUSH_ASSET_MAX_READ_BYTES (16 MiB) is checked from fs::metadata on the canonicalized leaf after the extension check and strictly before fs::read, so an over-cap asset is refused without its bytes ever being allocated (WR-06 / T-63-32).
- [Phase 63]: 63-14: the cap refusal stays EfxPaintMediaError::Io so read_one_brush_asset maps it to the existing BRUSH_READ_UNREADABLE per-entry reason — no sixth wire string, no whole-batch failure; the boundary is strict greater-than and both ends are pinned with sparse-file fixtures.
- [Phase 63]: brushCatalogSynced flips true inside applyBrushCatalogPayload's existing batch behind a compare guard and resetAquarelleBrushCatalog deliberately leaves it true: a post-close catalog is empty-but-known, not un-delivered
- [Phase 63]: Only an id the open marked in unavailableTipIds may skip per entry with a log; an unmarked missing body still refuses with the established no-stored-mask-bytes reason
- [Phase 63]: referencedCustomBrushIds reads engine.brushId (the tip id), never the top-level brushId the serializer stamps with the engine id; dry events carry none
- [Phase 63]: The save-law refusal splits on brushCatalogSynced: an unsynced realm names the missing project catalog, a synced-but-uncarried id is named with both causes; both refusals precede serialization so no save request is written
- [Phase 63]: 63-12: the publish is a notification, not part of the answer — the bridge injects a caught port (returned, not voided, to keep request→catalog→result order) and the handler logs a rejecting or throwing publish while still answering {ok:true, entry} (D-15, WR-04)
- [Phase 63]: 63-12: one total producer plus one total emitter make all three brush-import registrations rejection-free — a handler throw answers {ok:false, reason:'encode-failed'} through both the Tauri listener and the window CustomEvent path (WR-04)
- [Phase 63]: 63-12: TIP-01's 36,864-byte mask boundary is pinned at both seams — the wire guard refuses 36,863/36,865 and the handler refuses 36,865 before any IPC or publish
- [Phase 63]: 63-15: AQTL v3 appends engine.textureId presence-prefixed after the vector block and before pointCount (minimal pointCount 74->75, vector 118->119)
- [Phase 63]: 63-15: AQTL bumped to v3, v1/v2 refused with unsupported-version (no migration reader); stale v2 .snap caches refuse whole, track starts empty - accepted
- [Phase 63]: 63-15: codec carries ids verbatim (shape validation only); lift policy stays at the single projection toStudioStroke:207
- [Phase 63]: 63-15: absence stays absent on decode - engine rebuild adds textureId only when presence marker is 1
- [Phase 63]: 63-15: Studio texture pick remains realm-session state; restoring it after a realm reset is a separate UX decision, deferred
- [Phase 63]: CR-02 closed with a binding-scoped refusedRestore latch read in prepareSave before deps.write, not a backup artifact.
- [Phase 63]: Latch set by both refusal arms and never by missing; cleared only by bind/reset, a successful restore, or a successful sessionOnly purge commit.
- [Phase 63]: WR-12: inner unsupported-version AQTL becomes container code aqtl-retired with a pinned named notice; no migration reader (no-backward-compat law).
- [Phase 63]: CR-03: the close refusal is keyed on a controller latch episode (bind-incremented withheldEpisode + pure admitsWithheldClose gate) instead of a per-window boolean; the Studio compares closeWithheldAcknowledgedEpisodeRef and the refusal states that closing again discards the unsaved script.
- [Phase 63]: WR-15: hasWithheldContent()'s durable-base arm is scoped to live key ids plus session anchor VALUES; an unknown (null/absent) live key map stays conservative so no base this track owns is under-counted.
- [Phase 63]: Kept the 52.2-15 close-order source pin meaningful by widening its fixed slice 3600→4200 after the planned close-step expansion pushed the last pinned step out of range.
- [Phase 64]: viscosity law applied as two exact literals in Engine.step() with the constants (12.0 dissipation gain, 0.012 spread floor) recorded in a module comment, not as unused code constants
- [Phase 64]: the probe captures the adapter's private engine via a prototype tap on setManual so the gate can digest paper, transparent and white exports without widening the adapter API
- [Phase 64]: the spread boundary at viscosity 1 is pinned with 12-decimal closeness — 0.12*(1-0.9) is 0.011999999999999997 in binary64; 0 and 0.5 boundaries are decimal-exact and pinned with toBe
- [Phase 64]: 64-01 task 2 landed test-only with no RED (63-09 precedent — the tracer already shipped every behavior bullet; no RED was fabricated). Pre-milestone pixel baseline committed from d1fd7ea3c before the first source edit
- [Phase 64]: Medium popover state lives in the existing store (aquarelleMediumMenuOpen / aquarelleMediumMenuAnchor) because the app's vnode test harness mocks preact/hooks, making component-local signals unobservable; mirrors aquarelleBrushMenuOpen and aquarelleTextureMenuOpen.
- [Phase 64]: The watercolor medium record derives from DEFAULT_CANONICAL_PARAMS for all ten keys, so the neutral medium can never drift from the canonical defaults.
- [Phase 64]: pastel displays as Chalk per D-18: the id stays the serialized identity queryable by mediumById; the name is the user-facing label.
- [Phase 64]: MED-19 deferred to 64-06: 64-02 lands Body's canonical-set membership (all four bags, default 0) but the Body globals row ships in 64-06.
- [Phase 64]: Thickness is one document-resolution HALF_FLOAT_R target, not a ping-pong pair: nothing advects it, and History.swap reads fbs[0] and writes every framebuffer, so travel() pairs it as a one-element entry.
- [Phase 64]: bindFootprint is shared by drawStamp and drawRelief so the relief footprint cannot drift; drawRelief takes an optional brush/rect/rough/jitter so Lift reuses the lift brush and rect with grain zeroed for liftFS mask parity.
- [Phase 64]: The deposit is structurally guarded at emboss 0 (no GL call at all), and resizeDocument forward-copies the thickness so a resized sheet keeps its relief (Rule 2 completion of the plan's must_have).
- [Phase 64]: The brush group tag is compile-time only: no serializer, no .mce field, no Rust mirror; an absent tag reads the default medium and the response id stays the only persisted brush reference.
- [Phase 64]: Acrylic bristle striation is a shared procedural tip built on the existing hair-segment helper (16.0/15.8 ms vs the 15.1 ms fan baseline), not a machine-scoped texture.
- [Phase 64]: brushSections is a pure package export mapped by the library, so the empty-group omission is tested directly instead of being a component branch.
- [Phase 64]: The chalk dry-media stamp law was rescoped to an explicit dry list plus a complement smooth-path assertion because seven of the eight new responses carry non-zero roughness per the spec table.
- [Phase 64]: The pastel group keeps the pastel id but displays as Chalk (D-18) in both the section header and the medium dropdown.
- [Phase 64]: 64-04: the emboss shades via dot(n, L) - L.z, so a zero gradient and a zero intensity both yield exactly 1.0; mode 4 derives alpha from the unshaded reconstruction and scales only the premultiplied pigment
- [Phase 64]: 64-04: DEFAULT_LIGHT stores degrees (129.8/38.45/1) reconstructing normalize(vec3(-0.5, 0.6, 0.62)); drawDisplay is the only degrees-to-radians boundary and the relief sampler binds at unit 7
- [Phase 64]: 64-04: compare.mjs --differs-from prefers the committed baseline, then the same-session /tmp capture, then a named error; all three digest must differ and dimensions must agree
- [Phase 64]: Body curve: bodyCurve(body) = clamp01(body)^6 in scattering.ts (0.5 -> 0.015625 glaze, 1 -> true cover); D-14 supersedes spec 06 section 3's inline clamp and 64-08 extends the same module
- [Phase 64]: Cover pass: Engine.coverPass reuses the Lift program through the shared footprint binding (uRound 0) and draws fixed then relief only; 7-arg signature carries the dab's grain values
- [Phase 64]: Undo safety: both history pools are protected once per stamp before the first cover draw — touch(coverRect) for pool 0, history.protect(1, coverRect + PROTECT_MARGIN) for pool 1
- [Phase 64]: Body row is the ninth of ten globals between Viscosity and Emboss; probe gained --body, --scenario cover and bakeMs (median 33 -> 38 ms on 256x256)
- [Phase 64]: The pick seam reads the outgoing group before selectAquarelleTip (peek) and applies the incoming group's medium only on a real change; a non-preset id has no group and writes no medium.
- [Phase 64]: The committed selection patch stays { brushId, toolOverrides } with no params key; the medium moves the live bag only, so a card pick never rewrites a recorded stroke.
- [Phase 64]: 64-05: PaintDocumentLight IS the engine's LightSettings; absent resolves to DEFAULT_LIGHT from the package barrel, never retyped
- [Phase 64]: 64-05: the light is optional-additive — absent contributes no revision term and the parser never manufactures a default, so untouched projects save byte-identically
- [Phase 64]: 64-05: setDocumentLight is the sole writer — patch over current light, engine clamp bands, canonical-revision no-op, one bump and one ledger descriptor
- [Phase 64]: 64-05: launch envelope unchanged — the light rides the opaque document member end to end; no launch key/field added to TS or Rust
- [Phase 64]: scatteringDeposit guards the amount before multiplying (zero, negative or non-finite -> exactly 0), so 0 x Infinity can never become NaN; the body side is finite through bodyCurve (T-64-22)
- [Phase 64]: S = SCATTERING_MAX x bodyCurve(body) x amount is written into the pre-existing inkB.a at the three deposit sites and carried by settleFS into fixedB.a; no render target, texture or pass is added
- [Phase 64]: The white-gouache channel is retired outright (Pigment.white, WHITE_GOUACHE, bleachFS, settle keep, composite coverage), never flag-hidden; MED-37 audit is pinned as a test and recorded in 64-08-SUMMARY
- [Phase 64]: 64-07: lightSignature lives exported in engine/physicsPaintStudioSettings.ts (not a Studio local) so the behavioral signature row can import it — the Studio is source-pinned text only in the node vitest env
- [Phase 64]: 64-07: absent light and explicit DEFAULT_LIGHT both canonicalize to the 'default' signature token, so identical pixels never alternate between two signatures
- [Phase 64]: 64-07: handleDocumentLightChange is declared with a temporary void marker until 64-09 threads it into rightPanelProps (plan forbids the early panel key; noUnusedLocals would fail)
- [Phase 64]: Each display band reconstructs through the two-constant Kubelka-Munk layer-over-white form calibrated by half the absorption exponent, so the S=0 limit is the exact legacy exponential rather than an approximation (MED-34 / MED-35)
- [Phase 64]: The raw sinh/cosh KM denominator is replaced by its exp(-arg)-normalized twin and the reflectance complement is emitted in closed form, so every band stays finite and inside [0,1] for any deposit a stroke can reach (overflow at arg ~ 88 -> NaN)
- [Phase 64]: The display shader reads one broadband scattering scalar (iB.a + fB.a), scales it by the same granulation factor as the coefficients (D-16), and keeps the paper term as the final multiply (D-15); the epsilon branch emits the 16 legacy band line-pairs character for character
- [Phase 64]: The probe's high-definition sheet is 1024 square (no phase constant exists) and reports bakeMs + renderMs; durations are printed by the comparator and never compared, so cost cannot fail a byte-identity gate
- [Phase 64]: 64-09: the light rows fall back to props.light ?? DEFAULT_LIGHT from the package — the triple is never retyped in the app
- [Phase 64]: 64-09: row geometry mirrors the store bands (Azimuth 0..360 step 1, Elevation 0..90 step 1, Intensity 0..4 step 0.1); setDocumentLight stays the only wrap/clamp authority
- [Phase 64]: 64-09: label change scoped to TOP_PANE_TAB_LABELS.paper = 'Paper & Light'; tab id, order and aria-label untouched, label pins repointed never deleted
- [Phase 64]: 64-09: no new memo dep — efxPaintVersion.value already refreshes rightPanelProps on every document edit, setDocumentLight included
- [Phase 64]: 64-09: Task 2 behavioural row drives the deps surface against the real store (node env cannot import the Studio); the Studio wiring is source-pinned (64-07 precedent)
- [Phase 64]: 64-13: the coverage composite replaces the rev-4 erase seam wholesale (three scissored draws on one footprint, pigment-independent K = 8); Body 0 stays byte-identical and the app-side onCoverDab carry belongs to 64-15
- [Phase 64]: 64-13: the coverage sheet is a DoubleTarget pair from the start; drawDisplay binds cover.read and 64-14 owns the advection swap
- [Phase 64]: 64-17: both erase-era cover-over-wet directional claims retired (user decision) — the coverage crossing reads 49.66 vs the 34.05 prefix and 30.74 subtract references, above both, because the covering stroke now deposits its own near-opaque body (own-pigment 3.47 -> 14.54)
- [Phase 64]: 64-17: coverCrossPigment >= coverOwnPigment — the composite can leave the crossing within rounding of the covering stroke alone, never blanker
- [Phase 64]: 64-17: the cover-over-wet digest moved with 64-13's coverage model, not the drive cadence — removing the trailing rapid-entry fix is byte-identical (covering stroke already fixes after itself)
- [Phase 64]: advectCoverFS declares no keep uniform — the settle that reduces mobile pigment must not reduce coverage, so the cover advect keeps factor 1 by construction and a dried white film keeps its opacity.
- [Phase 64]: Coverage is the fifth and last positional entry in allocateHistory() pool 0, snapshotLayers() and travel()'s pool-0 map; relief.test.ts re-anchors the single-framebuffer assertion on pool0[length − 2].
- [Phase 64]: The lifecycle alpha box sits on the covering film's plateau (max 5x5 mean 0.90 at document (0.6465, 0.3652)) because the grain-scale union plateau is ~0.89-0.91 and the 0.90 pre-lift bar is only measurable there.
- [Phase 64]: Lift erodes coverage with the fixed draw's rect, last-written uAmount and ZERO/ONE_MINUS_SRC_COLOR pair — no new program, no new uniform — ordered after fixed and before the relief erode.
- [Phase 64]: The cover-lift probe is one plan-faithful traversal of the covering diagonal at pressure 0.8 (0.90 -> 0.53, 59%; a there-and-back scrub was measured and rejected).
- [Phase 64]: The merge slot keeps the field name liveAlphaCanvas while receiving the coverage canvas; the stored sheet stays the transparent export (ink gate, save path, clipboard, Lift).
- [Phase 64]: LiftFootprintShape's deposit-only optional fields (tipRotation, roughness, stampJitter) were deleted with coverShapeForBrush, their only producer.
- [Phase 64]: The punch call-site pin is five, all inside runAquarelleLiftErase — the transaction, not the call count, is the one-caller invariant.
- [Phase 64]: MED-38 is claimed at the source level only (one pigment export, one merge conversion, none in the Studio); live visual parity stays UAT row 9.
- [Phase 64]: The textured-tip P90 floor is calibrated from measurement (0, not the provisional 0.5): the chalk core occupies ~8% of the mandated box, below the 10% a top-decile bar needs; discrimination lives in the covered-fraction window, P10 crumb check, blue excess, absolute paper-white zero and the every-digest twin difference.
- [Phase 64]: The round twin gets no committed baseline: resolveReference prefers a committed baseline in --differs-from, so a committed twin would make the chalk gate pass vacuously against itself.
- [Phase 64]: Spike 001 criterion 2 is measured on the PIGMENT export through the spike's own rgbToHsv (lumaRatio 1.07, deltaHue -0.04 deg); the VERDICT's 0.982 transparent-export reading is recorded for traceability, and no latency pin is added.
- [Phase 64]: UAT rows 2/7/8 are re-specified, never answered: the diff-line-class gate pins three expected: lines plus updated:, ten pending rows, status testing, number 1, awaiting user response.
- [Phase 64]: 64-18: the light coalescer delegates equality to lightSignature and mints only the operationId; the Studio parks the gesture's first descriptor (a descriptor ref, never a light mirror) and records exactly one coalesced span at release, keeping the single setDocumentLight call site via writeDocumentLight
- [Phase 64]: 64-20: the deposit stays UNGATED — the plan's law is the transport gate, and the census is closed at the capture boundary where the FINAL film is known; a deposit gate read the dab's transient film and zeroed the Body-60 partial cover.
- [Phase 64]: 64-20: the capture-time clearance is an explicit user-authorized amendment to the must-have truth — frozen transport remains true, and the EXPORTED coverage may additionally be cleared where the final film reads paper-white (64-20 decision checkpoint).
- [Phase 64]: 64-20: the clearance is binary and scoped to cov > 0 — a cleared texel exports exactly zero coverage alpha and its pigment RGB passes through verbatim, so no surviving texel moves and Body-0 exports stay byte-identical.
- [Phase 64]: 64-20: the gate quantizes to RGBA8 (round to nearest) before the luma mean, so its line is the scan's line; no bar, threshold, comparator or invariant was widened.
- [Phase 64]: 64-19: the emboss light keys every real-frame cache revision (lightCacheTerm via the canonical lightSignature; required projection parameter so a forgotten site is a compile error)
- [Phase 64]: 64-19: one bounded re-bake per light change through applyAquarelleTimeline (one in flight, one queued follow-up, one busy-false follow-up, rejections swallowed); the last-seen light is a signature string ref, never a light mirror; draw-time re-lighting stays REJECTED (the thickness field is not persisted)
- [Phase 64]: Paper seed rides the optional-additive precedent: paperSeed?: number, absent reads as derivePaperSeed(layerId) (FNV-1a/2^32), one adapter option before the first stroke; resetSheet/setPaper keep the seed
- [Phase 64]: Rust mirror is declaration-class MceDocumentPaperSeed: paint document is opaque in Rust, so the cross-language pin is declaration-level with a documented no-validation asymmetry
- [Phase 64]: Bristle set consumes this.rng (the stroke traceSeed) at first dab; seeded stroke tracked by object identity, so a new stroke always re-seeds
- [Phase 64]: Carrier ships proxy wetness only (wet * coverage): uWetMode and the last-touch sampler are 64-24's, so the pass binds ten textures, not eleven
- [Phase 64]: Reservoir pair and shape target stay in docTargets() deliberately: membership buys disposal/wipe reach; shape re-upload at every stroke start makes a zeroed or replaced target unobservable
- [Phase 64]: No deposit change, no second engine, no document-sized target: D-29 delivery law honoured exactly; no committed baseline edited
- [Phase 64]: 64-22: the gather deposit averages the five nearest bristles' carried absorbance coefficients (never RGB), writes coverage exactly once, and erodes Body through the same gather — Body 0 byte-identical, all nine identity gates reproduce.
- [Phase 64]: 64-22: the Body mask's switch is uShapeLaw because the gather binds uShape as its shape-texture sampler; fixed/relief keep the shipped alpha-shaped and LINEAR laws unchanged.
- [Phase 64]: 64-22: Feather, Pickup and Refill are canonical, recorded and shown as Paint-tab rows; wetSeconds rides the record with no row because the panel's x100 reset would corrupt a seconds value.
- [Phase 64]: The bristle-edge census measures the transparent export's deposited darkness (1 - min(rgb) = the engine's darkAlpha), not the mode-4 pigment alpha: the coverage channel is the source-over union of 100+ dabs and saturates, so the alpha edge is a 0.8 px silhouette at every Feather (measured 0.8 px at Feather 0 and 100) while the film edge responds to D-22's feather band (measured 20.25 px -> 25.11 px at 1080²)
- [Phase 64]: A dash-gap station (the 4.3 dryness breakup) is recorded in edgeSkippedStations, never in edgeFailures: a dash is the trace law working, not a degenerate capture; a blank film and a station with fewer than three crossings stay named failures
- [Phase 64]: The plan's 0.2 plateau guard was calibrated for the saturated alpha field; on the film's darkness a real light-wash stroke reads 0.13-0.16, so the blank-film guard is EDGE_MIN_PLATEAU = 0.02 (a blank render is 0)
- [Phase 64]: D-24: the last-touch field is a document-sized exact-float R32F pair cleared to -604800 s (one week old) and carried through the whole-document lifecycle as the sixth pool-0 layer; the §3.4 gate exp(-age/wetSeconds)*coverage multiplies PICKUP only on the virtual clock
- [Phase 64]: D-25: the acrylic retune (water 26, bleed 22, flow 60, wetSeconds 12) is numbers in one record; D-22's Feather half is discharged by composition through the existing uSoftness band, no feather expression added
- [Phase 64]: The bristle-wet acceptance measures band darkness on the transparent export: fresh 50.64 vs agedWet 250.16 luma, and the uncommitted --wet-mode 0 proxy differs on all three digests (paper e083b0e3 vs 9eaef5be); the sheet pair records 9,331,200 B at 1080² and 33,554,432 B at 2K, frame cache 0 B
- [Phase 64]: 64-25 (CR-04): the coverage raster is read from its own 2D context (or a transparent scratch), never a white fill; the committed payload's alpha law is stated as OPAQUE TRANSMITTANCE (alpha 255 storage, coverage only in the 1 - cover exponent, display derivation 1 - min(rgb)), superseding 64-15 truth 4
- [Phase 64]: The last-touch carry is one rect-sized blit per dab: after a stamp-and-swap the halves differ only inside the just-stamped rect, so carrying that rect read-to-write restores the invariant without a document-sized copy (D-29).
- [Phase 64]: WholeDoc.layers.lastTouch travels as AGES: captureWhole converts with stampsToAges, uploadWhole re-stamps with agesToStamps into a NEW array (never mutating the cached record), and captureSheet/restoreSheet are pass-through so the law lives at one boundary.
- [Phase 64]: timeBaseMs is per-engine and monotonic: clearLastTouch writes the sentinel but never re-anchors; only setClock, which installs a different clock, starts a new base, so resizeDocument's raw-stamp copy keeps its meaning.
- [Phase 64]: The dead uAmount uniform was deleted (IN-04): the 261119-pod measurement made the bare coverage channel the weight, superseding 64-24 truth 3's 'bounded by the dab amount' clause; the supersession is recorded in the shader comment and the suite header.
- [Phase 64]: A refusal is the scheduler's knowledge, not a busy result: setBlocked parks ONE request while playback/Draft/wireframe holds and the blocked-to-idle edge drains it through the shipped single-run-in-flight path, spending no follow-up budget (64-27, WR-04)
- [Phase 64]: The unblock edge never starts beside a live run — the parked request becomes the queued follow-up (maxActive stays 1) — and both resolveIdleWaiters and settle()'s early return treat a parked request as non-idle (64-27)
- [Phase 64]: Sheet-cache identity is a canonical whole-event FNV-1a digest (sorted keys, typed length-framed encoding, total on malformed payloads); the count-only seedSignature walk is deleted — KEY = CACHE now restores only under the exact script. IN-05.
- [Phase 64]: The bristle-wet pickup floor is derived in source at half the committed baseline's recorded gap (199.52 to 99.76 luma); re-authoring the baseline requires re-deriving the floor, and a 49/50 collapsed response is now a named failure. IN-07.
- [Phase 64]: 64-29: the bristle-line gate is judged against a same-session twin, never a committed baseline (none exists until 64-36)
- [Phase 64]: 64-29: tipMix is resolved through buildBrushForStroke (the engine's own fallback law); the tip band bar is reference-aware (masked actual + plain reference only)
- [Phase 64]: 64-29: at HEAD the texture-tip mask registers (tipMix 1) but adds no separated bands (1 vs 1 at row 64/256 and column 64) — recorded for 64-35, no engine code touched
- [Phase 64]: 64-29: the bristle-line gate fails its own bars at HEAD (halo peakRel 0.4628/0.4493 vs 0.4, runs 3/4 vs 2) on all three surfaces — the recorded defect for 64-32/64-33/64-34
- [Phase 64]: Sheet-cache presence lives beside the digest: hasCacheableScript is the one predicate both remember sites and restoreCachedSheet ask, so the cache can no longer park a script it would refuse to restore (IN-02).
- [Phase 64]: IN-06 stays as shipped; the deferral records the dead seed function, the adapter's injected engine/clock seam and the 8 ms yield constant, the test-only caller, and the reopen trigger.
- [Phase 261210-rfv]: Wireframe suppression (261210-rfv): whole-feature cascade deletion in module-graph order (seams a2cda4601, view leaves e5e3fb0e8, Studio dac56e67a); surviving pins re-targeted to the shipped laws, never left stale; the repo token gate keeps only PaintOverlay.tsx (D-35)
- [Phase 65]: Converted decal_set map paths are absolute (pack_folder.join); per-map color_space stored verbatim from JSON rows; height takes bump's colorSpace else displacement's.
- [Phase 65]: Re-run guard returns converted:false with the existing set and writes nothing when folder matches and Diffuse+thumbnail exist.
- [Phase 65]: RED evidence recorded from Vitest TAP (no cargo adapter); Rust in-module tests committed in the same RED against a stub.
- [Phase 65]: Full PBR set + single Height: all seven outputs are RGBA lossless WebP at source resolution with RGB verbatim and A = opacity luma; Height follows the D-07 bump/displacement mix formula.
- [Phase 65]: Atomic staging: all seven outputs staged as uuid temp siblings and renamed only after every encode succeeds; cancel/error cleans everything and originals move last into original_quixel_files with pre-flight collision rejection.
- [Phase 65]: Progress ladder 0/10/20/35/50/65/80/100 is emitted by the service and forwarded as decal-conversion-progress keyed by jsonPath; re-run skip requires folder equality plus all seven outputs existing.
- [Phase 65]: Uniform-map sips test asserts the retry guard was exercised and the stored bytes equal the method-1 encode (320x200: method-6 38 B, method-1 44 B, under the 64 B floor yet sips accepts).
- [Phase 65]: imageStore.getById resolves decal refs to a synthetic ImportedImage whose project_path is source_path and thumbnail_path is the ref thumbnail_path (T-65-23) — only ref fields are exposed.
- [Phase 65]: importDecals resolves the pack folder as the JSON parent (or grandparent for original_quixel_files) and passes the existing decal_set matching folder_path to convertDecalPack.
- [Phase 65]: Import decal branch mirrors audio: missing port -> 'Decal import is unavailable', throw -> 'Decal import failed: <error>', null -> 'Decal import failed', success -> images [] with verbatim errors and decalRefs.
- [Phase 65]: requestImageImport kind widened to 'image' | 'audio' | 'decal' and forwards kind ?? 'image'; requestImageLibrary kind stays 'image' | 'audio'.
- [Phase 65]: decal_sets uses serde default plus skip_serializing_if Vec::is_empty and decal_sets?: MceDecalSet[] in TS, matching audio_assets/video_assets so empty lists stay omitted and absent keys parse.
- [Phase 65]: The Rust round-trip test asserts equality on serde_json::Value for saved and reopened manifests, proving absolute folder_path, thumbnail_path and six map paths stay byte-equal with no rewriting (D-10, D-13).
- [Phase 65]: readMceDecalSet rejects unknown keys before missing keys at set, maps and map-entry levels with errors naming the label and offending key or path; readMceDecalSets requires an array and labels entries decal_sets[] (D-13, D-15, T-65-27).
- [Phase 65]: mceFieldContract pins decal_sets on MceProject and the four 65-01 Mce* wire types in both languages with ALLOWED_ONE_LANGUAGE unchanged (still only MceSequence.fps) (T-65-28).
- [Phase 65]: hydrateReferenceSourceImagesFromLibrary pushes assetUrl(decalRef.source_path) for a fallback decalRef match after the imageStore.getById lookup and before the fallback image path join (D-15).
- [Phase 65]: The reference picker is single-select (same branch as audio) and buildConfirmedReferenceIds returns at most one id present in the listed images or decal refs; stale ids emit nothing (D-16, T-65-24).
- [Phase 65]: Reference-mode import routes .json paths case-insensitively to importDecalPacks and image paths to importFiles, then refreshes both listings and auto-selects the first converted decal id (D-01, D-12, D-14, D-17, T-65-25).
- [Phase 65]: Studio importDecalPacks throws the joined per-file errors only when result.decalRefs is empty and errors is non-empty so the named conversion error reaches the picker status (D-03); a partial result with decalRefs loads them via loadFromLibraryDecalRefs and returns ids without throwing.
- [Phase 65]: json is offered only by the reference picker's dialog filter; background and audio filters stay unchanged.
- [Phase 65]: loadFromMceDecalSets validates through readMceDecalSets before any write and batch-replaces decalSets plus derived libraryDecalRefs; toMceDecalSets returns fresh copies; updateProjectPaths leaves decal absolute paths untouched (D-13, T-65-26).
- [Phase 65]: isSingleSelectKind marks audio and reference single-select (replace-or-clear) while image stays multi-select; isDecalPackJsonPath splits reference paths case-insensitively so JSON routes to importDecalPacks and PNG/JPEG verbatim to importFiles (D-01, D-16, T-65-14).
- [Phase 65]: openPicker resets selectedIds, decalRefs and status loading on every open; a failed requestLibrary clears decalRefs so stale decal tiles never survive an error or reopen; buildConfirmedReferenceIds returns at most one listed id (D-15, D-16, T-65-11).
- [Phase 65]: The reference conversion run object (active json path set, cancelled flag, one-shot unsubscribe) is shared by importImages and cancel(); progress accepts only valid isDecalConversionProgress payloads for active paths with non-decreasing percent (D-02, T-65-12).
- [Phase 65]: cancel() while converting keeps the picker open at idle, clears selection, calls cancelDecalImport with active json paths only and ignores the cancelled outcome; idle cancel still closes (D-04, D-05).
- [Phase 65]: Total-failure conversion sets status error with the joined named per-file errors and selects nothing; partial multi-pack results and re-run skips auto-select the first decal id and settle idle (D-03, D-17).
- [Phase 65]: buildGalleryEntries lists image entries then one Diffuse tile per decal ref from assetUrl(ref.thumbnail_path); companion maps never appear; the view renders tiles from entry.thumbnailUrl (D-12, D-14, T-65-13).
- [Phase 65]: refreshDecalLibrary returns the current refs on a failed requestImageLibrary without throwing; the decal conversion ports (subscribeConversionProgress, cancelDecalImport) are wired only on the referencePicker controller (D-15).
- [Phase 65]: buildLaunchLibrary returns undefined unless the library result is ok and carries projectDir or decalRefs; when ok it carries images (empty when projectDir is empty), projectDir and decalRefs (?? []); the launch hook loads decal refs via imageStore.loadFromLibraryDecalRefs(library.decalRefs ?? []) after loadFromMceImages and passes the same launchLibrary to both hydrations (D-13, D-15).
- [Phase 65]: resolveReferenceSourceAssetUrls returns every matching URL in order: imageStore project_path assetUrl, fallback decalRef source_path assetUrl (absolute, never projectRoot-joined), fallback image projectDir/relative_path assetUrl, [] for unknown; hydrateReferenceSourceImagesFromLibrary delegates to it (D-15).
- [Phase 65]: Missing decal state is pinned as existing behavior: decode null yields one decode-failed missing entry with empty registered and null verdict; unknown ref yields asset-not-found with no decode call; a manifest decal ref resolves exactly one declared source_path URL (PROJ-11, D-15).
- [Phase 65]: readNonEmptyString in mceDecalSets now rejects whitespace-only id/name/color_space while returning valid strings verbatim (Rule 2 auto-fix); negative matrix adds companion roles roughness/cavity, bare-filename paths and blank strings (D-13, T-65-16).
- [Phase 65]: Disk-reference reopen pin asserts byte-equal decal_sets manifest paths, no image bytes, manifest-alone reopen resolution through resolveReferenceSourceAssetUrls([assetUrl(diffuse)]), updateProjectPaths no-rewrite, plus Rust serde absent-key default, omitted-empty key and byte-equal round-trip (D-10, D-13, PROJ-11).
- [Phase 65]: StagedOutput.backup_path backs a pre-existing output up to a hidden uuid .bak sibling; cleanup_staged restores backups byte-for-byte and removes only outputs this run renamed, and commit_staged deletes backups only after the originals move succeeds.
- [Phase 65]: preflight_originals_move fails closed on duplicate destination basenames before any write; move_file refuses existing destinations and move_originals restores already-moved originals in reverse on failure.
- [Phase 65]: Promoted service CANCELLED_ERROR to pub(crate) with the literal decal conversion cancelled unchanged so the command layer returns it and the TS test pins the Rust source declaration.
- [Phase 65]: DecalCancelRegistry (active HashMap<String, Arc<AtomicBool>> + pending HashSet<String>) behind OnceLock<Mutex<...>>; pure helpers take &mut registry so tests use a fresh local registry and begin_conversion consumes a pending cancel once (None) without registering a flag.
- [Phase 65]: clear_decal_conversion_cancels(paths: Vec<String>) registered immediately after cancel_decal_conversion; TS clearDecalConversionCancels invokes with a copied [...paths] array.
- [Phase 65]: Bridge importDecals breaks the loop on DECAL_CONVERSION_CANCELLED_ERROR without an error entry and awaits clearDecalConversionCancels(paths) in finally (failures ignored); non-cancel failures keep the path-prefixed error and continue.
- [Phase 65]: requestImageImport arms its 15 s timeout only when timeoutMs > 0 (kind decal = 0) so decal requests resolve from their result event while image requests keep the 15 000 ms deadline and cleanup.
- [Phase 65]: The conversion run lives in useRef<ConversionRun | null> with jsonPaths/cancelled/subscribed/unsubscribe/conversionInFlight and stays referenced through the post-conversion refresh window until importImages finally clears it.
- [Phase 65]: cancel() marks the run cancelled, stops the subscription, calls cancelDecalImport only while conversionInFlight is true, clears selection, sets idle and importing false, increments importAttemptRef and keeps the picker open.
- [Phase 65]: importImages captures importAttemptRef.current and only clears importing in the outer finally when the token still matches; cancelled checks after every reference await discard late refresh, auto-select and error state.
- [Phase 65]: Picker tests emulate Preact hook state across re-renders with a vi.hoisted hook-slot store backing useSignal/useComputed/useRef mocks, plus rows c11-c13 and the c9 CSS rule assertions.
- [Phase 65]: complete_after_finalize re-checks is_cancelled before commit_staged: on cancel it restores moved originals in reverse and calls cleanup_staged, so pre-existing outputs survive byte-for-byte and no original stays in original_quixel_files.
- [Phase 65]: commit_staged is the durable commit point: once it runs, cancel is no longer accepted, backups are removed (retried once on failure) and progress 100 is reported; leftover backup paths are logged with eprintln without failing the conversion.
- [Phase 65]: Test seams move_originals_with and complete_after_finalize_with take an on_moved hook; production move_originals and complete_after_finalize pass a no-op hook.
- [Phase 65]: copy_file_with_cleanup takes a FnOnce copy closure (fs::copy does not coerce to fn(&Path, &Path) -> io::Result<u64>); a failed copy removes its partial destination and returns the unchanged named failed-to-copy error.
- [Phase 65]: preflight_originals_move lowercases the destination file name as the duplicate key while the error names the actual offending mixed-case file.
- [Phase 65]: 65-12: pending cancels are batch-scoped — register_decal_conversion_batch records batch paths, request_cancel inserts pending only for registered batch paths and drops late cancels, clear_pending_cancels removes pending and batch registration without touching active flags or folders.
- [Phase 65]: 65-12: begin_conversion refuses an active JSON path or an active pack folder key with named busy errors and consumes a registered pending cancel once as Ok(None); finish_conversion removes active and folder entries only for the pointer-equal owning flag; pack_folder_key derives the folder key without I/O.
- [Phase 65]: 65-12: registerDecalConversionBatch copies the paths array before safeInvoke; importDecals awaits registration before the loop, fails closed with 'decal batch registration failed: <error>' and zero conversions, and awaits clearDecalConversionCancels in finally with no dead catch.
- [Phase 65]: 65-12: the bridge test mock spreads the real decalConversion exports through importOriginal while overriding convertDecalPack, clearDecalConversionCancels and registerDecalConversionBatch.
- [Phase 65]: 65-12: Task 1 RED was a compile-cycle RED on the new registry API (plan-permitted; Rust has no tdd-red-evidence adapter); Task 2 RED used a narrowed tap-flat target rerun for a classifier-valid RED_EVIDENCE_OK.
- [Phase 65]: 65-13: decal import requests are bounded by a 60 000 ms progress-driven inactivity watchdog (DECAL_IMPORT_PROGRESS_WATCHDOG_MS) armed at start and reset only by a progress event passing isDecalConversionProgress whose jsonPath is one of the requested paths; expiry resolves failedImageImportResult(operationId, 'Decal conversion timed out').
- [Phase 65]: 65-13: the decal progress listener is registered before emitTo and finally clears the timeout/watchdog timers and releases both unlistens; non-decal requests keep the fixed 15 000 ms timeout and 'Image import request timed out' error.
- [Phase 65]: 65-13: installPhysicPaintImageImportListener emitResult wraps the awaited eventApi.emitTo in try/catch with console.error logging and no rethrow so the window CustomEvent/postMessage fallbacks still run.
- [Phase 65]: 65-13: the listener test's listen mock resolves undefined so install falls through to its window-listener registration path and the returned cleanup removes the request-event and message listeners.
- [Phase 65]: 65-14: Picker beginDecalConversionBatch is an optional port so existing 65-03 conversion tests without the port keep passing
- [Phase 65]: 65-14: The picker awaits beginDecalConversionBatch with the json paths after the importDecalPacks availability check and before creating the conversion run; a rejected registration falls into the existing outer catch as error status
- [Phase 65]: 65-14: PhysicsPaintStudio wires beginDecalConversionBatch to registerDecalConversionBatch and throws new Error(result.error) on non-ok; port placed after importDecalPacks to keep the refreshDecalLibrary source-pin block intact
- [Phase 65]: DecalCancelRegistry assigns strictly increasing batch ids from 1 and scopes begin_conversion, request_cancel and finish_batch to the owning batch; finish_batch is idempotent and never touches active flags or folder ownership.
- [Phase 65]: Legacy clear_pending_cancels removes only orphan pending entries whose owning batch is absent, and legacy request_cancel without a batch flags any matching active conversion without recording a pending cancel.
- [Phase 65]: Pack-folder identity is normalized once in Rust (fs::canonicalize when resolvable, else absolute lexical normalization resolving . and .. and collapsing separators; lowercased only on macOS/Windows) and reused for active_folders, the D-04 existing-set compare, MceDecalSet.folder_path, resolve_decal_pack_folder and the bridge decalFolderMatchKey.
- [Phase 65]: The bridge importDecals port resolves each pack folder through resolve_decal_pack_folder and matches stored decalSets with decalFolderMatchKey; it never registers or clears a batch in the main realm.
- [Phase 65]: requestImageImport includes batchId only when defined, resets the decal watchdog only on valid progress for requested paths, sends cancelDecalConversionInBatch(path, batchId) for every requested path on timeout (legacy cancel when no batch), and catches a rejected emitTo by finishing the batch and returning a failed result.
- [Phase 65]: Progress milestones 15/18 around the diffuse encode, 90/95 around the Height encode and 98 after the finalize loop complete the ladder 0, 10, 15, 18, 20, 35, 50, 65, 80, 90, 95, 98, 100.
- [Phase 65]: The picker re-checks open.value and importAttemptRef after the openDialog and beginDecalConversionBatch awaits, clears importing and bumps the attempt token on close, finishes a late-resolved batch via finishDecalConversionBatch, stores batchId on ConversionRun and passes it to importDecalPacks and cancelDecalImport.
- [Phase 65]: PhysicsPaintStudio importDecalPacks wraps requestImageImport(paths, decal, batchId) in try/finally finishing the batch and logging Failed to finish decal conversion batch; the finish port logs non-ok without throwing and cancelDecalImport falls back to legacy cancelDecalConversion when no batch id is present.
- [Phase 65]: 65-16: opacity map role is optional in parse_pack (take instead of require_role); basecolor/specular/gloss/ao/normal stay strict and bump-or-displacement stays required
- [Phase 65]: 65-16: absent opacity is a constant 255 opaque mask at every alpha site (Diffuse loop, build_map_rgba, stage_named_map, build_height_rgba) with full-pixel displacement normalization; no opacity file fabricated or moved
- [Phase 65]: 65-16: a present opacity row that is missing, unreadable or dimension-mismatched still fails closed before any write; Phase 65 D-03 superseded 2026-12-16 by UAT gap G-65-4
- [Phase 65]: All seven output destinations are computed right after output_prefix(&pack)? and checked against every source (the JSON file and all resolved map paths) before the first decode or staging write; the output_file containment check and output_prefix validation moved up unchanged
- [Phase 65]: Both sides of the destination-vs-source comparison are canonicalized (fs::canonicalize, normalize_pack_folder fallback for sources, canonical_pack_folder.join(file_name) for a not-yet-existing destination), so symlink and dot-segment aliases are rejected
- [Phase 65]: A collision fails closed with decal pack: output {dest} collides with a pack source file and zero writes; precomputed destinations are reused for staging and persisted MceDecalSet paths so non-colliding packs are unchanged
- [Phase 66]: composeStampPixels accepts StampPixelBuffer (Uint8Array | Uint8ClampedArray) and returns Uint8Array so decodedKey.rgba and renderReferenceStampPixels output both compose and flow into encodeWebpFrame without a cast.
- [Phase 66]: renderReferenceStampPixels rasterizes at opacity 1 on a key-sized canvas; overlay opacity is applied once by composeStampPixels.
- [Phase 66]: selectReferencePrefilterSize uses halving mip (never upsizes, floor 1, 1x1 fail-closed on invalid dims); shared resolveReferenceDrawPlacement feeds transformBoundsCore, the Paint stamp and (66-04) the ghost draw.
- [Phase 66]: Studio reference Paint handler snapshots physicPaintStore.getRotoPhysicalContentRevision before async decode, re-validates keyId + canonical revision after encode, and CAS-writes through upsertCachedFrame(..., keyId, canonicalContentRevision, trackId).
- [Phase 66]: Photo Reference dialog Paint button uses native disabled with PHOTO_REFERENCE_EMPTY_SOURCE title; Cmd/Ctrl+Enter routes through the same requestPaint guard and Escape returns early unchanged.
- [Phase 66]: resolveReferencePaintPresentation returns a shared ENABLED constant and fresh disabled objects; order source presence -> source asset -> cell kind -> key inline bytes -> hidden -> opacity -> playback -> engine readiness -> mutation lock
- [Phase 66]: READY_REASON and MUTATION_REASON exported from rasterKeyPresentation.ts and re-exported as READY_PAINT_REASON / MUTATION_PAINT_REASON; no duplicated locked literals
- [Phase 66]: keyPixelsAvailable computed only for real-key cells via getRotoPhysicalRenderSource and requires inline renderedFrame.bytes; reference-only media carriers disable with 'Key image not loaded'
- [Phase 66]: paintAvailability overrides the 66-01 (!hasSource || !onPaint) fallback when provided; disabled-with-null-reason falls back to PHOTO_REFERENCE_EMPTY_SOURCE
- [Phase 66]: Studio lock term mirrors the handler guard expression with no new per-tick signal read; reactivity from existing render-body mutationLocked subscription plus memo deps
- [Phase 66]: No CSS edit needed: physicsPaintStudio.css already had .physics-paint-photo-reference-paint:disabled from 66-01
- [Phase 66]: Ghost draw now computes placement via resolveReferenceDrawPlacement and draws through drawReferencePlacement (no ctx.scale op; scale folded into drawWidth/drawHeight); source-string pin rejects hand-rolled mapping/degree constants in the ghost file
- [Phase 66]: Scripted-key confirmation uses one lazily created signal latched in a ref plus a target-key ref; confirmationOpen requires paintScripted === true and the target key id to match, and an effect resets the latch when the dialog closes, paintScripted flips or the target key changes
- [Phase 66]: Escape inside the confirmation closes only the confirmation (preventDefault + stopPropagation on the confirmation keydown) so the floating Photo Reference dialog stays open; Tab wraps between Cancel and Paint key using document.activeElement; Cmd/Ctrl+Enter is ignored while the confirmation is open
- [Phase 66]: Studio handler snapshots the pre-purge canonical content revision with physicPaintStore.getRotoPhysicalContentRevision(layerId, trackId) (never getRotoPhysicalRenderSource(...).contentRevision, which is rasterRevision), and re-reads it after the purge for the CAS write; the stillValid closure checks launch identity and live cell kind/keyId after the flush
- [Phase 66]: Scripted purge failure copy: unavailable -> "The key's painted pixels are not available — nothing changed.", reload-failed -> "The key's painted pixels could not be reloaded — nothing changed.", 0 purge -> "The key's script changed — nothing changed." (stale, no durable-base delete, no write)
- [Phase 66]: persistAfterPurge runs only for the scripted path after applyFrameModuleState(frame); scriptless keys write with the snapshotted canonical revision and skip flush/reload/purge/durable-base steps
- [Phase 66]: Task 3 is a test-locking task: the repeat/determinism/no-brush invariants were already delivered by 66-01 pure functions and the Task 2 handler, so the new tests were green on first run and no production file changed
- [Phase 66]: 66-05: purgeAquarelleFrameScript(frame, keyId?) skips events anchored to a different key, removes same-key anchored and unanchored same-frame events, keeps unscoped behavior and single revision bump.
- [Phase 66]: 66-05: Task 1 spec conflict resolved per behavior/must_haves — scoped purge returns 2 (removes key-a anchored id 1 and unanchored id 3), key-b anchored id 2 survives until unscoped purge.
- [Phase 66]: 66-05: Paint handler stillValid() is semantic (layerId/operationId/startFrame/stillOnTrack/real cell keyId/canonical revision) and re-checked after flush, decode, encode and inside the scripted branch before purge; stillOnTrack checks studioActiveTrackId and aquarelleSessionTrackIdRef.
- [Phase 66]: 66-05: Key snapshot is read only after flushAquarellePixels; script ownership is re-resolved on a fresh resolveStudioScriptCell(frame) before purge; post-purge phase sets paintPhase='purged' with applyFrameModuleState/persistAfterPurge before revision re-read, durable-base deletes only after commit, success resets capsule before publish.
- [Phase 66]: REFERENCE_DECODE_REASON is a local exported constant in referencePaintPresentation.ts keeping the single ./rasterKeyPresentation import; the decode guard runs right after sourceMissing and outranks the cell/key/visibility/opacity/playback/ready/lock checks.
- [Phase 66]: Studio computes referencePaintSourceVerdict once (null when referenceDialogLayerId is null), derives referencePaintSourceMissing and referencePaintReferenceDecoded from it via physicPaintStore.getDecodedImage(verdict.bytes), feeds referenceDecoded into the resolver and adds referencePaintReferenceDecoded to the referenceDialogPropsMemo deps.
- [Phase 66]: PhysicsPaintPhotoReferenceDialog computes paintDisabled before confirmationOpen from paintAvailability ?? (!controller.hasSource || !onPaint); confirmationOpen requires !paintDisabled, the reset effect depends on paintDisabled and closes the latch, confirmPaint early-returns when disabled, and the Paint key confirm button renders disabled with no title.
- [Phase 66]: 66-07: physicPaintStore latches failed decode tokens in _compositorDecodeFailed (checked after the frameLru hit and before the in-flight guard) and exposes pure-read getDecodedImageStatus returning 'ready' | 'pending' | 'failed'; reset() and registerReferenceSourceImage with new bytes clear the latch.
- [Phase 66]: 66-07: ReferenceDecodeStatus and exported REFERENCE_DECODE_FAILED_REASON ('Reference image could not be decoded') live in referencePaintPresentation.ts keeping the single ./rasterKeyPresentation import; failed is ordered after sourceMissing and before pending/cell/hidden checks.
- [Phase 66]: 66-07: PhysicsPaintStudio replaces the render-body getDecodedImage probe with a gated leaf useEffect (referenceDialogOpen.value && referencePaintVisibleInStudio, physicPaintVersion in deps) publishing { bytes, status } through a useSignal probe; referencePaintReferenceDecode is 'ready' off-gate, the probe status on matching bytes, else 'pending' and feeds the resolver input and dialog memo deps.
- [Phase 66]: 66-08: purgeAquarelleFrameScript deletes the frame serial counter only when no same-frame non-Dry event survives, so key-scoped purge survivors keep their serials and the next stroke continues above them
- [Phase 66]: 66-08: hasAquarelleScriptForKey(playFrame, keyId) mirrors hasAquarelleScriptForFrame's Dry/deleted semantics narrowed to the key (mutationId-undefined and unanchored legacy strokes match any key; anchored strokes match only their own key)
- [Phase 66]: 66-08: resolveFrameScriptOwner keeps the real-cell/empty-keyId early null guard and delegates to hasAquarelleScriptForKey so every Studio consumer is key-aware through the single resolver
- [Phase 66]: 66-08: the Paint handler compares postEncodeScripted against the pre-flush scripted snapshot after the post-encode stillValid guard and before const payload in both directions; the subsumed scripted-branch pre-purge ownership guard is removed
- [Phase 67]: The sheen leaves the multiplicative shade sum: crestGlint = specDelta * (1.0 - uFlat) is added as vec3(crestGlint) to lit after the hue tint, so crests exceed the EMBOSS_SHADE_MAX 1.5 cap while the EMBOSS_SHADE_FLOOR 0.35 keeps shadows legible (D-16, D-17, PROJ-14).
- [Phase 67]: The central difference widens to two document texels (EMBOSS_STRIDE 2.0) in both neutral and surface arms — same five relief taps, ten samplers and two normalizes; flat field still gives n = (0,0,1) and delta exactly 0 (D-18, D-22).
- [Phase 67]: Mode 4 keeps the shipped pigment reconstruction byte-identical under the neutral guard shade == 1.0 && crestGlint == 0.0 and derives straight alpha from lit via litMin subtraction otherwise; the surfaceMode4 fragment is deleted and one shared guard serves all four variants (D-19, D-22).
- [Phase 67]: reliefShade is a closed export background: shader uMode 5 early-returns R = floor(128.0 + (shade - 1.0) * 128.0 + 0.5) / 255.0, G = clamp(crestGlint, 0.0, 1.0), B 0, A 1; out-of-sheet texels return 128/255 red; Engine MODE maps reliefShade to 5 and the app port union mirrors it (PROJ-14, D-19).
- [Phase 67]: DEFAULT_LIGHT (125/75/2), the Light panel ranges and the physical Lambert response are unchanged; no new sampler, uniform or dependency is added (D-20, D-21).
- [Phase 67]: Erosion is the negative deposit through the existing reliefFS: drawRelief(-digAmount) under FUNC_ADD / ONE / ONE gives c' = c - digAmount*f, then gl.blendEquation(gl.MAX) with drawRelief(0) over the identical footprint clamps dst' = max(c', 0) - no new shader, program or uniform (D-14, D-15, PROJ-16).
- [Phase 67]: digAmount = Math.abs(reliefAmount) carries no cap: the subtraction law clamps at c = 0 by construction and an amount above 1 still clamps at 0; the if (digAmount > 0) guard keeps Emboss 0 inert (no eachDab, rng, touch or draw) (D-13).
- [Phase 67]: The dig branch is the first statement of case brush and reuses the reversed dab chain verbatim (solidFilm renamed to solidDig so solidMarker's const solidFilm count stays 1); eachDab is called with a single-expression arrow to reliefDig so scattering's braced callback anchor is untouched.
- [Phase 67]: The 261128-pfd smoothing law is deleted end-to-end with no dead code: reliefSmoothFS leaves shaders.ts; RELIEF_SMOOTH_*, reliefScratch, the reliefSmooth program, ensureReliefScratch and reliefSmoothDab leave Engine.ts; createDocument/restore clears keep forgetLayer followed by disposeTargets.
- [Phase 67]: The recorded flag chain stays byte-identical (pointerdown latch, scriptBegin 11th arg, onStrokeEnd declaration and call, AQTL bit 7, never-open-layer gate); only prose comments and the Cmd+drag shortcut help ('Erode the relief (no paint)') changed.
- [Phase 67]: reliefDepth is required (no default) on AquarellePhotoEvent, the JSON photo arm and the roto script photo marker; legacy AQTL v9/v8 binary buffers decode as reliefDepth 1 (v8 keeps blendMode normal).
- [Phase 67]: AQTL bumped v9 -> v10 by appending the f64 reliefDepth after the u8 blend code; the read set adds 10 while v3..v9 stay readable; the one-photo layout is pinned at 116 bytes with blend 107 and reliefDepth 108.
- [Phase 67]: The JSON photo arm requires reliefDepth with no default: missing, non-finite or out-of-range fails json-invalid, matching the required blendMode law.
- [Phase 67]: AquarellePhotoPlacementInput.reliefDepth is required (no default in recordAquarellePhotoPlacement); record state forwards input.reliefDepth verbatim into createPhotoEvent and the payload RangeError door stays the single validator (67-08, D-01).
- [Phase 67]: reliefDepth survives restore and key remap (restore keeps the event whole; remap spreads ...event); the ripple fixture sweep sets reliefDepth: 1 without loosening any assertion (67-08).
- [Phase 67]: 67-09: PhotoReferenceTrack.reliefDepth is a readonly display-preference field after blendMode (0..1, 1 = 100%, 0 = exact neutral, D-01/D-02); the interface doc comment's display-preference field list gains reliefDepth.
- [Phase 67]: 67-09: parsePhotoReferenceTrack allow-lists reliefDepth, defaults only a missing field (undefined) to 1 (legacy JSON), rejects any non-number/non-finite/out-of-range value with the exact message 'PhotoReferenceTrack: reliefDepth must be a finite number between 0 and 1.' and returns it frozen.
- [Phase 67]: 67-09: the unknown-members message now ends '..., transformLocked, blendMode, reliefDepth.'; the reorder/unknown-members/reveal literals were extended with reliefDepth without loosening any pin.
- [Phase 67]: 67-09: four typed PhotoReferenceTrack literal fixtures (document, store, package) carry reliefDepth: 1; the remaining store newTrack literal ripple is owned by 67-10 (logged in deferred-items.md).
- [Phase 67]: 67-10: setPhotoReferenceReliefDepth rejects a non-number/non-finite/out-of-range reliefDepth fail-closed with 'invalid-relief-depth' (never clamps) and writes through _setPhotoReferenceDisplayProperty — no undo entry, no documentRevision or track revision bump, same-value no-op.
- [Phase 67]: 67-10: setPhotoReferenceSource's frozen newTrack literal carries reliefDepth: 1 (D-02 default: on at 100%).
- [Phase 67]: 67-10: encodeCanonicalPhotoReferenceDisplay appends reliefDepth:<encodeCanonicalNumber> after the blendMode term — the single display encoder feeds the sync fingerprint, save fingerprint and layer change token; encodeCanonicalPhotoReference is unchanged so both revision legs stay byte-identical across a reliefDepth edit.
- [Phase 67]: 67-10: the last two typed PhotoReferenceTrack literals (physicPaintBridge.launchPackBytes.test.ts, documentSyncPushGuard.test.ts) carry reliefDepth: 1, closing the required-field ripple started by 67-09.
- [Phase 67]: 67-11: the Relief depth row sits inside the Compositing accordion right after the Opacity block so the first output/aria-label lookups in the dialog test stay bound to Opacity.
- [Phase 67]: 67-11: the controller drops a non-finite percent before calling setReliefDepth(layerId, percent / 100); setPhotoReferenceReliefDepth remains the fail-closed range authority (D-01).
- [Phase 67]: 67-11: referencePaintReliefDepthAvailable is true only when the live verdict ref names an imageStore.decalSets entry (a converted decal carries a Height map, D-02); a plain image source disables the row with PHOTO_REFERENCE_RELIEF_UNAVAILABLE_TITLE, no source shows PHOTO_REFERENCE_EMPTY_SOURCE.
- [Phase 67]: 67-11: the Paint record call forwards referenceTrack.reliefDepth verbatim from the live track into the required AquarellePhotoPlacementInput.reliefDepth field (T-67-24).
- [Phase 67]: 67-11: the relief block reuses the opacity block's CSS selectors via grouped selectors instead of duplicating the styling.
- [Phase 67]: DECAL_RELIEF_TOOTH_WEIGHT (0.25) and DECAL_RELIEF_PAPER_HEIGHT_MID (0.5) live in decalRelief.ts as the single source of truth that 67-05's decalReliefFS interpolates via glslFloat; the D-06 tooth gate is deliberately absent and 67-07 retrofits it on both sides.
- [Phase 67]: decalReliefMask fails closed to 0 on non-finite alphaByte as well as non-finite opacity (T-67-10); depositDecalReliefIntoField returns 0 without touching the field for non-finite depth or opacity, with RangeError guards firing first.
- [Phase 67]: createDecalHeightImageLoader memoizes the decode promise by URL (distinct sourceRefs resolving to the same URL share one decode) and catches synchronous throws from resolveHeightUrl and loadImage so it never rejects (T-67-12).
- [Phase 67]: rasterizeDecalReliefPlacement wraps the shared sampler in try/catch and returns null before any canvas allocation on bad width/height/image dims/projectWidth (T-67-11); the raster carries only Height R + alpha mask — paper height, depth and opacity stay GPU-side (D-04, D-26).
- [Phase 67]: 67-05: decalReliefFS interpolates DECAL_RELIEF_TOOTH_WEIGHT (0.25) and DECAL_RELIEF_PAPER_HEIGHT_MID (0.5) from decalRelief.ts via glslFloat — one calibration source shared with the 67-04 CPU law; raw template pins the interpolation, rendered export pins 0.25/0.5.
- [Phase 67]: 67-05: Engine.depositDecalRelief returns before any GL work on non-finite or <= 0 depth/opacity or a mismatched raster; row-flips the canvas-order raster into a fresh Uint8Array, uploads RGBA8 LINEAR, binds units 0/1, draws ONE/ONE into this.relief full-target, disables BLEND and deletes the temp texture (T-67-13).
- [Phase 67]: 67-05: createAquarelleEngineAdapter exposes depositDecalRelief behind if (disposed || !engine) return — total without WebGL2 and after dispose; host EngineAdapter<P> interface untouched (T-67-14).
- [Phase 67]: depositPhotoRelief receives the placements newly deposited on the frame per path: OFF progressive delta (photosByFrame), paintSeedVariation cumulative active list (resetSheet wiped the field), legacy per-turn delta via reliefDeposited counter (trailing photo never deposits).
- [Phase 67]: The bake deposit seam is awaited inside the adapter slot right before captureFrameWithCoverage; a throw fails the produce turn (no capture/encode) — fail-loud engine error.
- [Phase 67]: loadDecalHeightBitmap is fail-soft (fetch/createImageBitmap/decode/dimension failures resolve null, bitmap closed), memoized one decode per URL, and createDecalReliefDepositSeam is a no-op when the adapter lacks depositDecalRelief.
- [Phase 67]: TDD RED evidence captured with vitest junit reporter (strict TAP classifier rejects multi-line YAML diff diagnostics); Task 2 RED commit carried a compilable stub module per 67-04 precedent.
- [Phase 67]: The gate curve is 1 - smoothstep(0, 1, above) on the coverage quantity (PROJ-15 / D-06 Claude's-discretion clause): full tooth at above 0, toothGate(0.5) = 0.5, exactly 0 at above 1; non-finite toothGate input fails closed to 0 and non-finite aboveComposite inputs map to 1 (opaque -> gate 0).
- [Phase 67]: The gate input on the brush side is the existing coverage channel texture(uCover, vUv).x sampled directly (this.cover.read.tex[0], written by the dab chain before the relief slot); on the decal side it is the clamped union 1 - (1 - mask) * (1 - clamp(uCover.x, 0, 1)) of the placement mask and the paint coverage.
- [Phase 67]: The 67-04 tooth constants (0.25 weight, 0.5 paper-height mid) are interpolated once into TOOTH_GATE_GLSL via glslFloat — deleting the two inline const declarations decalReliefFS carried since 67-05 keeps one calibration shared by the CPU mirror and both GPU shaders.
- [Phase 67]: The brush deposit modulates multiplicatively: o0 = vec4(uAmount * f * (1.0 + uTooth * tooth)); tooth defaults to 0 so the signed erode, Lift and reliefDig draws stay exact neutral (factor 1.0) with their call literals byte-identical — only brushRelief passes tooth 1.

### Pending Todos

None yet.

### Blockers/Concerns

- [Phase 60] Two zoom findings remain open advisory after the 2026-11-09 re-verification: WR-01 (mandatory `scroll-snap` may quantize the anchored fractional scroll write) and WR-02 (the 6px content gutter is omitted from three pointer-to-frame projections). Both are non-blocking; live UAT passed 5/5 and the full suite is green.
- [post-Phase 60] Code review of the interleaved quick/debug commits raised WR-05 (cursor seat re-applies the rail transform to already-transformed coordinates — ring renders `s²` when rail scale ≠ 1) and WR-06 (roto settle can force-reload the base mid-playback). Not phase-60 scope; unverified by UAT.
- `.mce` paint-field enforcement does not exist yet — `mceFieldContract.test.ts` covers `Mce*` interfaces only while the paint document rides as `HashMap<String, Value>`; motion persistence needs a dedicated load → save byte-identical round-trip pin.
- Four persistence carriers must move as one change or motion silently fails: `serializeRuntimeIntoDocument`, `encodeValidatedEfxPaintTrackContent`, `buildEfxPaintDocumentSyncFingerprint`, and the layer change token (this defect class already cost PKG-06 and BKG-09).
- [Phase 61] CR-01 (false "not applied" banner on an unchanged per-vertex colour commit) was FIXED by quick 261112-hfk (`749d79dec`); WR-01 (the paint-control seam discards its `Promise<boolean>` so a refused patch leaves the live control diverged with no message) and WR-02 (the orphan-focus window key route has no floating-dialog guard) remain open advisories from `61-REVIEW-DISPOSITION.md`.
- [Phase 61] Quick 261111-wd6 revised VEC-04 mid-phase; the Phase 61 verification records three accepted overrides (61-03 colour prohibition, 61-10 per-vertex-paint-properties prohibition, and truth 11's simple-ribbon render-mode clause). Anyone re-reading older plans should treat those clauses as superseded rather than violated.
- [Phase 62] Six review findings are recorded and deliberately deferred in `62-REVIEW-DISPOSITION.md` (0 open): WR-02 conversion drops recorded stylus tilt (`tx`/`ty` stamped 0), WR-03 busy gates are not re-read after the durable-base await (fails closed), WR-04 both cancelled-bake undo replays refused (silent return), IN-01 unreachable `'lift-vector': 'Eraser-Vector'` label, IN-02 the Vertex colour reading omits the `anchorWidthTarget` guard, IN-03 the `requestAquarellePathEdit` doc over-claims that no refusal leaves a selection. All are non-blocking; UAT 10/10 and verification 49/49 passed.
- [Phase 62] The UI audit dropped from 18/24 to 15/24 after the UAT changes (`62-UI-REVIEW.md`): curve entry has no pending/failure signal, the Vertex colour row shows the first anchor's swatch beside a "Mixed" caption, and the curve-editing / vector-category vocabulary has no help entries. Advisory only — no blocker; candidate for a follow-up quick.
- v2.0.1 debt carried in PROJECT.md Context: VIS-02/04 token drift, mixed rail-set header accent, the one-shot prompt's pending window, and the unconfirmed 261105-p9i live native UAT rows.
- [v2.2.0] Phase 63 closed the tip-mask registration and project-open scoping work (TIP-12/TIP-17): masks register inside the open await before the first stroke replay, and opening a project replaces the catalog and the registry. Phase 64's Viscosity must reach live pass, bake and replay identically (MED-05/06); replay determinism is its acceptance bar.
- [Phase 63] AQTL is now v3 — a presence-prefixed `engine.textureId` sits after the vector block and before `pointCount`. v1/v2 bodies refuse with `unsupported-version` and no migration reader exists: stale v2 `.snap` caches refuse whole on first open and that track starts empty. Accepted by design; reintroducing an older AQTL reader would reopen the no-backward-compat law.
- [Phase 64] The 17 committed probe baselines are expected-red by design: 64-31 added five alpha-law report fields and the re-capture authority (64-36) is deferred. Same-session gates and scenario invariants are green (neutral-256, white-over-blue 1080/100, cover-lift, cover-advect, cover-textured, red-over-blue-50). Do not lower a bar or hand-edit a baseline to make them green.
- [Phase 64] Deferred, not gaps: the Play-Script dialog bake renders with the engine default light (64-07) and IN-06's dead seed path remains to be retired. Review IN-01 (lazy coverage export) and IN-02 (unreachable guard) remain open infos.
- [v2.2.1] Roadmap created 2026-12-14: Phases 65-67 map PROJ-01..13 (spec `SPECS/v2.2.1/image-projection-decals.md`; §5 design questions stay open for discuss). Phase 65's Megascans conversion must honour each map's JSON colorSpace and the OpenGL green-up normal (decode `2c − 1`, masked by opacity); Phase 66's stamp must share one transform mapping with the ghost (preview = render) and stay off the brush path; Phase 67's relief must mix the decal height with `uPaper.g` and be byte-identical at depth 0. Removed 2026-12-19: original Phase 67 Projection Commit Integrity (PROJ-08..10) is superseded by quick 261217-s2u — Decal Relief renumbered 68 → 67, Studio API/MCP 69 → 68.
- [Phase 66] Four review findings remain open advisory from the 66-07/66-08 re-review (`66-REVIEW-DISPOSITION.md`): WR-01 the terminal decode-failure latch cannot recover for re-registered same bytes; WR-02 the capture flush gate opens against the active track, not the capture's session track (residual 6 s stall on divergence); IN-01 an inaccurate comment/test title; IN-02 frame-only `hasAquarelleScriptForFrame` remains at key-context gates. Non-blocking — UAT 7/7 and verification passed.

## Deferred Items

Items acknowledged and carried forward from previous milestone close:

| Category | Item | Status | Deferred At |
|----------|------|--------|-------------|
| Persistence | DF-01: `.mce` save and fixed-path Physics Paint cache publication are not one cross-resource transaction | Non-blocking `NEW_SCOPE_FROM_VERIFIER` | Phase 43.1 closure, 2026-08-10 |
| Persistence | DF-02: native cache publication does not sync the containing directory after rename/exchange | Non-blocking `NEW_SCOPE_FROM_VERIFIER` | Phase 43.1 closure, 2026-08-10 |
| Loop Clips | DF-03: provenance-only Loop Clip replacement can be treated as a no-op | Non-blocking `NEW_SCOPE_FROM_VERIFIER` | Phase 43.1 closure, 2026-08-10 |
| Security | DF-04: browser frame-sync does not authenticate `postMessage` origin, source window, or launch identity | Non-blocking for Phase 43.1 | Phase 43.1 closure, 2026-08-10 |
| macOS distribution | Developer ID signing, notarization, stapling, and Gatekeeper validation | Preparation complete in quick 260730-mn0; credentialed release scheduled for v1.0.0 Phase 53 | v0.8.0 closure |
| Architecture | Headless batch adapter replay / editor-driven renderFromStrokes / forceDryAll path | Excluded | v0.7.0 failure post-mortem |
| debug_sessions | studio-blend-off-corruption | awaiting_human_verify | 2026-10-12 (v1.0.0) |
| debug_sessions | studio-track-physical-edits | fix-applied | 2026-10-12 (v1.0.0) |
| todos | 261003-d08-tier-parity-harness-rescope.md | (presence-only) | 2026-10-12 (v1.0.0) |
| quick_tasks | 260905-ibd-perf-stop-per-frame-workflowstrip-action | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 260911-sli-surface-armed-solo-on-the-track-row | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 260913-52r-52-2-cutover-regressions-f-e-c-d | missing | 2026-10-12 (v1.0.0) |
| quick_tasks | 260920-j5r-wr-01-52-3-guard-scrub-gap-entries-must- | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 260920-k34-fond-preload-gate-export-must-read-the-a | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 260924-m7w-quick-8b-physics-stroke-settles-bolder-t | incomplete | 2026-10-12 (v1.0.0) |
| quick_tasks | 260924-nqe-quick-8c-redo-bound-the-physics-settled- | incomplete | 2026-10-12 (v1.0.0) |
| quick_tasks | 260924-ort-water-coupled-deposit-cutoff-in-transfer | incomplete | 2026-10-12 (v1.0.0) |
| quick_tasks | 260924-pyp-measure-production-s-continuous-aa-raste | incomplete | 2026-10-12 (v1.0.0) |
| quick_tasks | 260928-dh1-paint-deposit-debug-kill-the-pixel-speck | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 260930-wm6-sans-cuisson-kill-the-post-stroke-cookin | automated-ready | 2026-10-12 (v1.0.0) |
| quick_tasks | 261009-6ee-audio-modal-grouped-field-layout-shared- | unknown | 2026-10-12 (v1.0.0) |
| quick_tasks | 261009-v0s-audio-properties-panel-re-flow-timeline- | unknown | 2026-10-12 (v1.0.0) |
| uat_gaps | 46/46-UAT.md | testing | 2026-10-12 (v1.0.0) |
| uat_gaps | 47/47-UAT.md | passed | 2026-10-12 (v1.0.0) |
| uat_gaps | 50/50-UAT.md | passed | 2026-10-12 (v1.0.0) |
| uat_gaps | 53/53-UAT.md | unknown | 2026-10-12 (v1.0.0) |
| verification_gaps | 46/46-VERIFICATION.md | human_needed | 2026-10-12 (v1.0.0) |
| verification_gaps | 47/47-VERIFICATION.md | human_needed | 2026-10-12 (v1.0.0) |
| verification_gaps | 52.1/52.1-VERIFICATION.md | human_needed | 2026-10-12 (v1.0.0) |
| verification_gaps | 36.2/36.2-VERIFICATION.md | gaps_found | 2026-10-12 (v1.0.0) |
| deferred_items | 52.2/deferred-items.md: Deferred Items — Phase 52.2  Out-of-scope discoveries found during execution (not caused by this phase's plans; do not fix here).  - **WINDOWS.md ledger coun... | acknowledged | 2026-10-12 (v1.0.0) |
| deferred_items | 52.5/deferred-items.md: 1. Pre-existing typecheck errors — `ToolType '"move"'` (3 errors)  - **Found during:** 52.5-01a Task 1 GREEN (full `pnpm --filter efx-motion-editor run typec... | acknowledged | 2026-10-12 (v1.0.0) |
| deferred_items | 52.5/deferred-items.md: 2. Pre-existing test suite failure — `PhysicsPaintStudioView.test.ts` (collection error)  - **Found during:** 52.5-01a Task 1 GREEN (full `vitest run`: 4443 ... | acknowledged | 2026-10-12 (v1.0.0) |
| debug_sessions | roto-unknown-physic-layer | awaiting_human_verify | 2026-11-02 (v2.0.0) |
| debug_sessions | script-playback-draws-nothing | awaiting_human_verify | 2026-11-02 (v2.0.0) |
| todos | 261024-frame-fade-compositing.md | (presence-only) | 2026-11-02 (v2.0.0) |
| quick_tasks | 261105-p9i-extend-rail-with-key-or-paint-inside-mot | unknown — code landed (`8bf0ab4ed`, `715c9c155`) and audit-verified; live native UAT rows unconfirmed | 2026-11-05 (v2.0.1) |
| quick_tasks | 261107-sg3-move-hand-tool-to-canvas-tool-for-zoom-p | unknown — completed, commit `5973f30e5`; scanner sees no UAT status file | 2026-11-14 (v2.1.0) |
| quick_tasks | 261107-tfp-ui-boundaries-from-phase-59-rail-motion- | unknown — completed, commit `68d7d1cc2`, UAT approved; scanner sees no UAT status file | 2026-11-14 (v2.1.0) |
| quick_tasks | 261108-gh0-rail-motion-follow-up-lucide-easing-icon | unknown — completed, commit `94b246ed7`, UAT approved 2026-11-08; scanner sees no UAT status file | 2026-11-14 (v2.1.0) |
| quick_tasks | 261113-fkm-vector-paint-global-colour-apply-replace | unknown — completed, commit `8adfa44ce`, UAT approved 2026-11-13; scanner sees no UAT status file | 2026-11-14 (v2.1.0) |
| uat_gaps | 61/61-UAT-QUICKS.md | unknown — 0 open scenarios; follow-up instruction doc, not a UAT file (61-UAT.md is complete, verification passed) | 2026-11-14 (v2.1.0) |
| debug_sessions | roto-script-drops-texture | diagnosed | 2026-12-14 (v2.2.0) |
| quick_tasks | 261116-inu-imported-only-brush-textures-from-a-user | unknown | 2026-12-14 (v2.2.0) |
| quick_tasks | 261116-qhm-painted-stroke-path-edit-is-a-plain-vect | unknown | 2026-12-14 (v2.2.0) |
| quick_tasks | 261119-pod-reproduce-the-reference-brush-s-look-ins | missing | 2026-12-14 (v2.2.0) |
| quick_tasks | 261123-kpy-validate-v2-3-0-studio-paint-modifier-re | unknown | 2026-12-14 (v2.2.0) |
| quick_tasks | 261123-pee-hold-paint-wet-until-dry-no-auto-dry-wet | unknown | 2026-12-14 (v2.2.0) |
| quick_tasks | 261127-khp-pickup-under-aliasing-fix-bristle-brush- | incomplete | 2026-12-14 (v2.2.0) |
| quick_tasks | 261127-lpj-follow-up-to-quick-261127-khp-measured-n | incomplete | 2026-12-14 (v2.2.0) |
| quick_tasks | 261128-ghi-enhance-feather-noise-le-feather-noise-1 | unknown | 2026-12-14 (v2.2.0) |
| deferred_items | 64/deferred-items.md: 64-07 — `bakeAquarelleScript` still renders with the engine default light | acknowledged | 2026-12-14 (v2.2.0) |
| deferred_items | 64/deferred-items.md: 64-17 — `physicPaintBridge.test.ts` reports an unhandled error in the full app suite | acknowledged | 2026-12-14 (v2.2.0) |
| deferred_items | 64/deferred-items.md: 64-14 — `white-over-blue` criterion-1 invariant fails on covered paper-white | acknowledged | 2026-12-14 (v2.2.0) |
| deferred_items | 64/deferred-items.md: 64-30 / IN-06 — dead seed path: `seedAquarelleEngine`, the adapter's injected engine/clock seam, `yieldToHostMs` | acknowledged | 2026-12-14 (v2.2.0) |

### Quick Tasks Completed

| # | Description | Date | Commit | Directory |
|---|-------------|------|--------|-----------|
| 261217-h8y | pickup over the committed key cache — painting on a reference-stamped key blends with the image; UAT APPROVED (artist) 2026-12-17 | 2026-12-17 | 1f18d8013 | [261217-h8y-pickup-over-the-committed-key-cache-pain](./quick/261217-h8y-pickup-over-the-committed-key-cache-pain/) |
| 261217-lze | auto-color — sample the canvas color at press and paint the stroke with it; UAT APPROVED (artist) 2026-12-17 | 2026-12-17 | 30b5237c4 | [261217-lze-full-auto-color-sample-the-canvas-color-](./quick/261217-lze-full-auto-color-sample-the-canvas-color-/) |
| 261217-s2u | photo placement as a script event — Reference Paint records a photo placement event that survives re-render; UAT APPROVED (artist) 2026-12-18 | 2026-12-17 | 97f5253b7 | [261217-s2u-photo-placement-as-a-script-event](./quick/261217-s2u-photo-placement-as-a-script-event/) |
| 261218-qrc | Studio UI arrangement — manual colour pick deactivates Auto-color; Photo reference to canvas stack; stack to right-middle; Auto-color mini dropdown before Dry; UAT APPROVED (artist) 2026-12-18 | 2026-12-18 | 7d9f3cebc | [261218-qrc-ui-arrangement-in-studio-1-in-studio-pai](./quick/261218-qrc-ui-arrangement-in-studio-1-in-studio-pai/) |
| 5 | studio paint: Photo reference camera icon toggles its dialog (orange while open, click again closes); dialog remembers its dragged position and first-opens right-inside-canvas; UAT APPROVED (artist) 2026-12-18 | 2026-12-18 | 8240fe915 | — |
| 261218-vgz | Studio Photo Reference modal overhaul — accordion card (Colour reference / Geometry / Compositing+Opacity), Paint/Geometry + Visibility switches, live geometry steppers + proportional scale + reset, auto-fit, paint blend mode, seats + padding, sound modal seat + Sound button in canvas stack, Auto-color photo gating; UAT APPROVED (artist) 2026-12-19 | 2026-12-18 | 6d92447d3 | [261218-vgz-studio-reference-image-enhancement-modal](./quick/261218-vgz-studio-reference-image-enhancement-modal/) |
| 261219-p9u | Studio UI defaults — Render light 35/39/1 + Pressure size 50; photo reference import 10/10/20; SliderStepper rows + no-uppercase copy (CLAUDE.md rule); Auto-color two-click toggle | 2026-12-19 | 07cdc6c88 | [261219-p9u-ui-arrangement-in-studio-image-reference](./quick/261219-p9u-ui-arrangement-in-studio-image-reference/) |
| 261220-egc | Studio stroke settings: Tool filter gains Photo and All strokes (all except photo); Select all button for filtered bulk delete; UAT APPROVED (artist) 2026-12-20 | 2026-12-20 | cd5ee2003 | [261220-egc-studio-in-edit-move-stroke-modal-the-fil](./quick/261220-egc-studio-in-edit-move-stroke-modal-the-fil/) |
| 261220-f3y | Studio acrylic over a Reference Paint photo's dark areas left leaf-shaped holes under solid acrylic — real cause: the coverage-composite zero-base singularity `pow(0, 1 - cover)`; base transmittance floored at fromSRGB(1/255) in displayFS + merge LUT + photo-bake LUT (plus the photo pickup gate); UAT APPROVED (artist) 2026-12-20 | 2026-12-20 | 83af2d254 | [261220-f3y-photo-not-wet-paint-pickup](./quick/261220-f3y-photo-not-wet-paint-pickup/) |
| 261220-gs6 | Paper grain vs paint thickness — thickness-gated paper tooth (PROJ-15/D-06): pure deposits, display toothVisibility, Solid Body grain floor removed; Studio Pickup label → Blend; UAT APPROVED (artist) 2026-12-20 | 2026-12-20 | 30a234f0b | [261220-gs6-milestone-v2-2-1-after-phase-67-paper-gr](./quick/261220-gs6-milestone-v2-2-1-after-phase-67-paper-gr/) |
| 261220-ibm | Per-stroke Emboss on the Medium surface responses — RG16F surface marker (R law weight, G gain-weighted numerator), per-texel solidAmp, uSolidGain deleted; UAT APPROVED (artist) 2026-12-20 | 2026-12-20 | 138927a6b | [261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss](./quick/261220-ibm-milestone-v2-2-1-quick-per-stroke-emboss/) |
| 261220-owk | Progressive per-stroke Replace relief law on the Medium responses (reliefReplace 0..100, pre-deposit erode gate, layer merge + live reliefAt); UAT APPROVED (artist) 2026-12-20 | 2026-12-20 | e7aaa735e | [261220-owk-milestone-v2-2-1-quick-progressive-per-s](./quick/261220-owk-milestone-v2-2-1-quick-progressive-per-s/) |
| 261221-fte | Light-touch progressive Replace — per-dab lightness drive (inverted pen pressure / mouse speed EMA), Render-tab Replace row, RG Y-lane per-texel layer weight, drive probe rows, skill docs; UAT APPROVED (artist) 2026-12-21 | 2026-12-21 | 73f279d99 | [261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr](./quick/261221-fte-read-specs-v2-2-1-gsd-quick-prompt-01-pr/) |
| 261221-kwj | Pressure size px addition serves all eight Medium surface responses (gate = surface-bristle set; isSolidResponseId retired); UAT APPROVED (artist) 2026-12-21 | 2026-12-21 | f0b0b6011 | [261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr](./quick/261221-kwj-read-specs-v2-2-1-gsd-quick-prompt-05-pr/) |
| 261221-lqu | Dual-band SliderStepper (direct-drag) — blue Brush size thumb + yellow Pressure size thumb + two readouts on a 1012 px track, eight Medium surface responses; Render tab Pressure size row moved; studio restyle; UAT APPROVED (artist) 2026-12-21 | 2026-12-21 | 089a01e09 | [261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro](./quick/261221-lqu-validate-read-specs-v2-2-1-gsd-quick-pro/) |
| 261221-om0 | Paper tooth burial by thickness — normalized film per Medium response (MEDIUM_FILM_REFERENCE, TOOTH_BURIAL_FRACTION 0.5), toothVisibility + colour gate paperColourVis, tooth-burial probe calibration; UAT FAILED (artist) 2026-12-21 — closed as failed, reverted d74ef96fb | 2026-12-21 | 47c096861 | [261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa](./quick/261221-om0-read-specs-v2-2-1-gsd-quick-prompt-02-pa/) |
| 261221-vac | Paper tooth v2 — paper-free deposit, normalized film tooth gate (MEDIUM_FILM_REFERENCE, TOOTH_BURIAL_FRACTION 0.5), gated paper reads, relative solidSurf, manual-only Replace, probe v2; UAT FAILED (artist) 2026-12-21 — closed as failed, reverted 9bb48cd96 | 2026-12-21 | a14e6592c | [261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa](./quick/261221-vac-read-specs-v2-2-1-gsd-quick-prompt-06-pa/) |
| 261222-fhh | Relief grain leveling — Medium burial thickness, Law 1 display+deposit gates, Law 2 layer+direct equalization; probe tooth-burial v3, pins, skill docs; round-1 fix: paper-fond display compensation + paper-seed alignment; UAT APPROVED (artist) 2026-12-22 | 2026-12-22 | 0b774ba71 | [261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re](./quick/261222-fhh-read-specs-v2-2-1-gsd-quick-prompt-07-re/) |
| 261222-sdc | Medium thickness pressure taper — reliefTaper taper on reliefAmount (replaces embossPress at both sites), gather burial ramp smoothstep(0.25, 0.60), probe row 9 sweep, skill docs; UAT APPROVED (artist) 2026-12-22 | 2026-12-22 | 99c13fc8b | [261222-sdc-medium-thickness-pressure-taper-quick-26](./quick/261222-sdc-medium-thickness-pressure-taper-quick-26/) |
| 261222-tgt | Paper emboss decoupled from the brush Emboss — uPaperEmboss paper-level law, probe row 10, Paper tab setting, skill docs; calibrated default 0.3, range 0..2, Pen 1B 0 (9da460911); UAT APPROVED (artist) 2026-12-22 | 2026-12-22 | d7278a7b5 | [261222-tgt-paper-emboss-decoupled-from-the-brush-em](./quick/261222-tgt-paper-emboss-decoupled-from-the-brush-em/) |
| 261222-vo7 | Medium edge-thickness ridge — reliefEdge 0..100 tilt-asymmetric relief lip at the stroke border, pressure split (ridgePress p², RIDGE_BASE_SPLIT 0.25), RIDGE_GAIN 128.0, probe row 11, Edge thickness row in the Paint tab Relief group beside Emboss, skill docs; UAT APPROVED (artist) 2026-12-23 | 2026-12-23 | 0b0340dbf | [261222-vo7-medium-edge-thickness-ridge-a-raised-rel](./quick/261222-vo7-medium-edge-thickness-ridge-a-raised-rel/) |
| 261223-nih | Edge thickness default 20 on the 8 Medium presets + water dilution law — Watercolor/Water wet tools erode emboss thickness per dab (RELIEF_DILUTE_GAIN 0.25, RELIEF_DILUTE_MAX 0.5), probe row 12 water-dilute, skill docs; UAT APPROVED (artist) 2026-12-23 | 2026-12-23 | 7b326c536 | [261223-nih-milestone-v2-2-1-quick-edge-thickness-de](./quick/261223-nih-milestone-v2-2-1-quick-edge-thickness-de/) |
| 261223-pep | Softened §4.2 bristle run value-jitter — dark runs 0.94–0.99 (was 0.80–0.92), light 1.02–1.06 (was 1.04–1.12), neutral unchanged; probe pigment digests re-baselined, skill docs; UAT APPROVED (artist) 2026-12-23 | 2026-12-23 | 0c3419a48 | [261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br](./quick/261223-pep-milestone-v2-2-1-quick-soften-the-4-2-br/) |
| 261224-j3y | Brush size ↔ Max size: pressure-invariant Medium surface base (pressureTaperFactor), linear diameter(p) = brushPx + maxPx·p, 'Max size' label, ONE 512 px dual-band track (pinned/merged); UAT APPROVED (artist) 2026-12-24 | 2026-12-24 | 5fa13bcf5 | [261224-j3y-brush-size-max-size-pressure-size-respon](./quick/261224-j3y-brush-size-max-size-pressure-size-respon/) |
| 25 | dual-band Brush size / Max size labels select the draggable band — click brings that slider to top z-index (owns Max size 0 drags); only the selected label is white; UAT APPROVED (artist) 2026-12-24 | 2026-12-24 | bf6862e8a | — |
| 261225-gdd | Medium pressure-thickness gain — reliefPressure 0..100 (Paint tab 'Pressure thickness' row, default 50), thicknessGain wraps reliefTaper + SOLID_HEIGHT burial ramp, ridge exempt via uRidgeAmount, play-script record/replay; UAT APPROVED (artist) 2026-12-25 (11/11 rows) | 2026-12-25 | f5d348895 | [261225-gdd-feature-a-new-medium-parameter-that-owns](./quick/261225-gdd-feature-a-new-medium-parameter-that-owns/) |
| 26 | Top bar: Edge thickness + Pressure thickness cloned from the Paint tab Relief group after Emboss (same keys, shared row law, 0..100; hide tiers 1050 / 890); dual-band declined — two plain sliders kept; UAT APPROVED (artist) 2026-12-25 | 2026-12-25 | adb021ac5 | — |
| 261225-hvk | Blender tool — brush-stroke mixer after Water replacing the rail Pen (coupled colour + relief smear, dilution, brush-carried tip, watercolor push/mix, own visibility context); UAT FAILED (artist) 2026-12-25 — looked like an eraser; superseded by 261225-mwa | 2026-12-25 | be6f1b009 | [261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re](./quick/261225-hvk-read-specs-v2-2-1-gsd-quick-prompt-03-re/) |
| 261225-mwa | Blender dab law repaired — mask-at-source deposits (colour + relief), mass-conserving dilution spread (BLENDER_DILUTE_SPREAD 0.5, blenderCarry = w/spread²), probe keepFrac 0.94–0.98 re-baselined; UAT FAILED (artist) 2026-12-25 — hard additive darkening + pushed paint out; superseded by 261225-o78 | 2026-12-25 | 085a42f8f | [261225-mwa-fix-the-blender-dab-law-the-stroke-erase](./quick/261225-mwa-fix-the-blender-dab-law-the-stroke-erase/) |
| 261225-o78 | Blender border blend — in-place convex neighbourhood mix (BLENDER_MIX_RADIUS 0.75, BLENDER_MIX_TAPS 12), no lag/push/wet arms, probe 9 rows re-baselined; UAT FAILED (artist) 2026-12-25 — closed: reads as a blur; superseded by GSD-QUICK-PROMPT-08 (Blend = pigment-free Medium brush) | 2026-12-25 | 2f045914a | [261225-o78-blender-border-blend-replace-the-motion-](./quick/261225-o78-blender-border-blend-replace-the-motion-/) |
| 261226-qeu | Blend = pigment-free Medium stroke (o78 blur law deleted); Blend response dropdown + Relief rows; blender probe, baselines, skill docs; UAT APPROVED (artist) 2026-12-26 (11/11 rows) | 2026-12-26 | fafa43547 | [261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl](./quick/261226-qeu-read-specs-v2-2-1-gsd-quick-prompt-08-bl/) |
| 261227-ctf | Blend ignore paint mask option (blendIgnoreMask, default ON) — skip the blank-paper gate so the stroke border brushes out on the paper; switch row, probe + baselines + skill docs; UAT APPROVED (artist) 2026-12-27 (9/9 rows) | 2026-12-27 | a99423646 | [261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl](./quick/261227-ctf-read-specs-v2-2-1-gsd-quick-prompt-13-bl/) |
| 261227-e2b | Blend over a projected photo — pigment-free Blend picks up a photo placement (stroke-scoped base pickup, uPhotoBase gate, bake photo base binding, photo-blend probe); UAT APPROVED (artist) 2026-12-27 (5/5 rows) | 2026-12-27 | 1466a53f6 | [261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph](./quick/261227-e2b-read-specs-v2-2-1-gsd-quick-prompt-09-ph/) |
| 261227-ikj | Auto-color continuous — re-sample canvas colour every N CSS px of stroke travel (autoColorResamplePx 0=off default, Re-sample row, press-frozen pick base, colorStops + per-sample pigment replay, color-stops probe; UAT round 1 bristle carrier step law; UAT round 2 coalesced seam, colour merge, per-sample live pigment ramp, painted-placement pick); UAT APPROVED (artist) 2026-12-27 (8/8 rows) | 2026-12-27 | 497a4b23b | [261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au](./quick/261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au/) |
| 261227-qi8 | Photo reveal brush mode (bare R; Medium strokes route to the e2b Blend-over-photo record) + hold-to-peek photo overlay (bare H, display-only) + Auto-color exclusivity; skill docs; UAT APPROVED (artist) 2026-12-28 (10/10 rows) | 2026-12-27 | 395cb9cfd | [261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph](./quick/261227-qi8-read-specs-v2-2-1-gsd-quick-prompt-14-ph/) |
| 261228-fmr | Photo reveal photo-print law (Medium stroke deposits the photo base pixel; pressure → transparency) + colour-source thumb (Pipette/Image/ImagePlus) + Auto-color menu Photo reveal toggle; UAT APPROVED (artist) 2026-12-28 (10/10 rows) | 2026-12-28 | dfaeefcf7 | [261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph](./quick/261228-fmr-read-specs-v2-2-1-gsd-quick-prompt-15-ph/) |
| 261228-jgk | Photo reveal reference-first source (reference prints, no Paint placement) + pen-pressure print opacity (printPress) + H peek shows reference + Auto-color switch toggles; UAT APPROVED (artist) 2026-12-28 (12/12 rows) | 2026-12-28 | 94b8a2d75 | [261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph](./quick/261228-jgk-read-specs-v2-2-1-gsd-quick-prompt-16-ph/) |
| 261228-moi | Photo reveal round 2 — one Auto-color/Photo reveal mode switch, full-reach print pressure (PRINT_PRESS_FULL), Opacity ceiling via the stroke layer, Watercolor reveal through the dab alpha; UAT APPROVED (artist) 2026-12-28 (11/11 rows) | 2026-12-28 | db59cddc5 | [261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph](./quick/261228-moi-read-specs-v2-2-1-gsd-quick-prompt-17-ph/) |
| 261228-obg | Watercolor reveal round 3 — source-over photoInk deposit through the wash's own alpha (additive stamp removed) + photoPrint script save (Rust script-library guard); UAT APPROVED (artist) 2026-12-28 (9/9 rows) | 2026-12-28 | fd0731b89 | [261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph](./quick/261228-obg-read-specs-v2-2-1-gsd-quick-prompt-18-ph/) |
| 261228-qv5 | Photo reveal paint-only opacity override (photoRevealOpacity + Photo reveal tab) + two-tab Auto-color dropdown (Auto color \| Photo reveal); UAT APPROVED (artist) 2026-12-28 (12/12 rows) | 2026-12-28 | 304726a3e | [261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph](./quick/261228-qv5-read-specs-v2-2-1-gsd-quick-prompt-19-ph/) |
| 261229-fu7 | Medium photo tips — per-stroke photoTips bag (count, spread, sizeJitter) on the 8 Medium surface responses; projected dab, per-tip photo colour, tipColors record + replay, Paint-tab Photo tips group, probe photo-tips; UAT APPROVED (artist) 2026-12-29 (7/7 rows) | 2026-12-29 | 34679dfb1 | [261229-fu7-medium-photo-tips-per-stroke-phototips-b](./quick/261229-fu7-medium-photo-tips-per-stroke-phototips-b/) |
| 261229-m9x | Photo spray follow-up — 3rd Auto-color tab + 4-mode R cycle, rotation/opacity jitter on the photoTips bag, reference-photo availability, oil-large dab image; UAT APPROVED (artist) 2026-12-29 (8/8 rows) | 2026-12-29 | 86f260ed1 | [261229-m9x-photo-spray-follow-up-uat-approved-26122](./quick/261229-m9x-photo-spray-follow-up-uat-approved-26122/) |
| 261229-orb | Photo spray/reveal follow-up — 260 px 3-tab dropdown icons, swatch Image/ImagePlus/SprayCan, Shift relief dig, inverted watercolor Cmd reveal, 100% H peek; UAT APPROVED (artist) 2026-12-29 (8/8 rows) + follow-up fixes 5577105ae (orb-2: legible icons, Medium print over paint, spray Cmd print) + 5a4918fc2 (photo opacity = brush opacity) | 2026-12-29 | b03bc05f0 | [261229-orb-photo-spray-photo-reveal-follow-up-uat-2](./quick/261229-orb-photo-spray-photo-reveal-follow-up-uat-2/) |
| 261229-srh | Auto-color popup: 3-tab strip -> four Photo-Reference-style accordions + first Color accordion (mini palette); opening an accordion activates its mode; UAT APPROVED (artist) 2026-12-30 (7/7 rows) | 2026-12-29 | 41adc944f | [261229-srh-auto-color-popup-accordions-beads-efx-mo](./quick/261229-srh-auto-color-popup-accordions-beads-efx-mo/) |
| 261230-7c0 | Auto-color dropdown follow-up — one background, FG-thumb trigger, right-sidebar Color-tab sub-tab variant (261229-srh follow-up); UAT APPROVED (artist) 2026-12-30 (7/7 rows) + 7 live-UAT polish rounds (cee553d22..b8f40e405) | 2026-12-30 | 4f2c0d96a | [261230-7c0-auto-color-dropdown-follow-up-261229-srh](./quick/261230-7c0-auto-color-dropdown-follow-up-261229-srh/) |
| 261230-fe1 | Studio modal positions — Photo Reference + Document sound first-open beside the canvas action stack, vertically centred in the canvas region (shared rightCanvasCenterSeatOffset law, UAT round 1); opening either closes the other; UAT APPROVED (artist) 2026-12-30 (7/7 rows) | 2026-12-30 | 4e46a4832 | [261230-fe1-in-studio-change-modals-positions-set-ph](./quick/261230-fe1-in-studio-change-modals-positions-set-ph/) |
| 261230-fum | In studio Add double preview of brush size/pressure size, with the brush size in white and the pressure size in 30% gray; UAT APPROVED (artist) 2026-12-30 (7/7 rows) | 2026-12-30 | 761109f29 | [261230-fum-in-studio-add-double-preview-of-brush-si](./quick/261230-fum-in-studio-add-double-preview-of-brush-si/) |
| 261230-gft | Studio script delete with rail: dialog root-app centered + fix 'payload bytes is malformed' on both choices; UAT APPROVED (artist) 2026-12-30 (4/4 rows + follow-up rounds 1-5) | 2026-12-30 | 9d3e24b68 | [261230-gft-studio-script-issue-when-delete-a-script](./quick/261230-gft-studio-script-issue-when-delete-a-script/) |
| 261230-jsj | Dab brush — fifth colour mode: normal-colour projected multi-tip dab (shared photoTips bag, five sliders) on Medium's 8 surface + Watercolor's 11 responses; R cycle, accordion, sidebar sub-tab, FG cue, spray-only Cmd marker; design superseded by 261230-llr (artist UAT); UAT APPROVED (artist) 2026-12-30 through the chain (llr 12/12 + mz4 10/10 rows) | 2026-12-30 | 7151328a8 | [261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da](./quick/261230-jsj-read-specs-v2-2-1-gsd-quick-prompt-20-da/) |
| 261230-llr | Dab brush fix after live UAT — independent Paint-tab toggle (switch + five sliders) usable with Solid color / Auto color; four colour modes, 4-step R, four sub-tabs/accordions restored; toggle gate on normal/auto; UAT APPROVED (artist) 2026-12-30 (12/12 rows) | 2026-12-30 | fff13bc6c | [261230-llr-fix-dab-brush-after-live-uat-make-dab-br](./quick/261230-llr-fix-dab-brush-after-live-uat-make-dab-br/) |
| 261230-mz4 | Dab brush follow-up after live UAT — per-response dab memory (toggle + five sliders), Paint-tab Reset lands dab OFF, scripts keep dab on replay; UAT APPROVED (artist) 2026-12-30 (10/10 rows) | 2026-12-30 | 97f3f74d2 | [261230-mz4-fix-dab-brush-follow-up-after-live-uat-p](./quick/261230-mz4-fix-dab-brush-follow-up-after-live-uat-p/) |
| 52 | Studio tab scrollbars always shown (idle opacity 1), 5px thumb inset 5px off the right card border; Scripts tab inset 1px (4px panel padding) so its thumb matches the other tabs and clears the list (list padding-right 8px) — all right-panel tabs incl. Scripts; UAT APPROVED (artist) 2026-12-30 | 2026-12-30 | 86067e47e + 424a7ba80 | — |
| 53 | Studio FG swatch opens on the palette colour (#ff6633) instead of the paint store's dark-blue default — sync settings.color into the swatch at mount + mirror every active-colour change in handleActiveColorChanged; UAT APPROVED (artist) 2026-12-30 | 2026-12-30 | e32d6a9d3 | — |
| 261230-oqo | Fix editor render for paint layer — live underlay resolves the same committed base as the capture pin (Studio pale vs editor denser); UAT APPROVED (artist) 2026-12-30 (8/8 rows) | 2026-12-30 | 72abe04bd | [261230-oqo-fix-editor-render-for-paint-layer-cache-](./quick/261230-oqo-fix-editor-render-for-paint-layer-cache-/) |
| 261230-rcz | Dab brush colour-mode gating + Auto-color Photo source from the Photo Reference — dab group native-disabled in Photo spray/reveal; Photo availability = placement OR frame-resolved reference (shared helper); UAT APPROVED (artist) 2026-12-30 (7/7 rows) | 2026-12-30 | 8da1c6681 | [261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da](./quick/261230-rcz-read-specs-v2-2-1-gsd-quick-prompt-21-da/) |
| 261230-suy | Pen 1B photo reveal / spray / dab + Dab brush in Photo reveal — neutral print gathers, isBristleResponseId gates, reveal+dab scatter, probe rows, skill docs; UAT APPROVED (artist) 2026-12-31 (11/11 rows) | 2026-12-31 | d86aa740e | [261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe](./quick/261230-suy-read-specs-v2-2-1-gsd-quick-prompt-22-pe/) |
| 261231-lng | Studio slider themes — LED ladder (top bar) + rack knob/rack grid (Paint tab), Paint-tab Max size, Studio modal rack themes; UAT APPROVED (artist) 2026-12-31 (18/18 rows) + 3 live-UAT polish rounds (ab996e401..4d99f0d9c) | 2026-12-31 | 8363a213b | [261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-](./quick/261231-lng-full-read-specs-v2-2-1-gsd-quick-prompt-/) |
| 58 | Studio sidebar + timeline grips — right-panel toggle moved to the sidebar's left edge (grip dot-grid in the 11 px gutter, 2 px left padding, 3 px gap to the tabs, slide-in open/close animation); timeline strip handle = the same dot-grid at the top edge (header lowered 8 px, STRIP_CHROME_HEIGHT_PX 140); shared StudioGripDots SVG (19 dots, 2x2 blocks, 4 px pitch, #9aa1aa, crispEdges); Color-tab swatches square + gapless; UAT APPROVED (artist) 2026-12-31 | 2026-12-31 | 93e2e921d | — |
| 270101-fsi | Watercolor photo-colour — colour per point: linear-sRGB gradient between re-sample stops along the stroke via the per-sample pigment channel (live = committed); probe + baseline + skill docs; UAT round 1 (cfa642d77); UAT APPROVED (artist) 2027-01-01 (6/6 rows) | 2027-01-01 | 3664aba89 | [270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa](./quick/270101-fsi-read-specs-v2-2-1-gsd-quick-prompt-12-wa/) |
| 60 | Studio color swatch — no border on unselected swatches; selected ring inset so it no longer overlaps the neighbouring swatch; UAT APPROVED (artist) 2027-01-01 | 2027-01-01 | 53c11ccc1 | — |
| 61 | Studio right-sidebar 1px right shift — top (Color/Brush/Paper/Light), tool (Paint/Track/Audio), navigation (Scripts/Onion/Motion) and colour-mode sub-tabs shift 1px right together with the whole tab content (panel padding-left 11→12px; strip-level 1px padding reverted); UAT APPROVED (artist) 2027-01-01 | 2027-01-01 | 1698e1044 | — |
| 62 | Studio right-sidebar scrollbar 1px wider toward card border (6px thumb via --sidebar-scrollbar-thumb-width, inset 5→4px right-pane / 1→0px scripts); scripts rows padding-right 8→12px (+2px narrower on the right, follow-up 292d9fd72); UAT APPROVED (artist) 2027-01-01 | 2027-01-01 | 12f2c42fe | — |
| 63 | Studio right-sidebar grip band halved 32px -> 16px to bring stacked tab rows closer (8px (−75%) clipped the grip dots); UAT APPROVED (artist) 2027-01-01 | 2027-01-01 | 7447d3b69 | — |
| 270101-kz9 | Medium relief crest light — additive crestLift on the surface arm (studyShadeC − 1) × RELIEF_CREST_GAIN 4.0, bounded at paper white; relief-crest probe + baseline + compare invariant; skill docs; UAT APPROVED (artist) 2027-01-01 (11/11 rows) | 2027-01-01 | bd92dc0e6 | [270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi](./quick/270101-kz9-read-specs-v2-1-gsd-quick-prompt-24-medi/) |

## Roadmap Evolution

- Phase 59: Rail motion channels + v7 interface (v2.1.0, first free global number; Phase 57 retired and never reused)
- Phase 60: Studio timeline horizontal zoom (inserted after 59 — shares the frame→pixel pitch expressions)
- Phase 61: Vector painting tool (spike-gated on per-vertex watercolour feasibility)
- Phase 62: Painted-stroke curve editing (depends on Phase 61's editing surface)
- Phase 63: Brush Tip Pipeline (v2.2.0, plan-backed from specs 01-02 — real tip mask, embedded `brushPack`, three built-in tips)
- Phase 64: Medium Engine (v2.2.0, plan-backed from specs 03-08 — Viscosity, five Medium profiles, thickness/emboss, Body order, brush groups, scattering)
- Phase 65: Reference Source Import & Megascans Decal Conversion (v2.2.1, spec `SPECS/v2.2.1/image-projection-decals.md` — PNG/JPEG source import, Quixel Megascans pack → Specular/Glossiness PBR set in the project image library; PROJ-01, PROJ-02, PROJ-11)
- Phase 66: Reference Placement & Paint Stamp (v2.2.1 — existing reference tools + Photo Reference modal Paint button, source-over straight alpha, repeatable, no brush path; PROJ-03..07, PROJ-12)
- Phase 67: Decal Relief & Paper Grain (v2.2.1 — decal height mixed with `uPaper.g` paper tooth into the relief field; depth 0 exact neutral; PROJ-13; renumbered from 68 when Projection Commit Integrity was removed as superseded by quick 261217-s2u)
- Phase 68: Studio API/MCP (v2.3.0 — renumbered from Phase 69 after the Phase 67 removal; originally moved from Phase 65 to make room for v2.2.1's phases)

## Session Continuity

Last session: 2026-12-19T11:25:04.230Z
Stopped at: Completed 67-07-PLAN.md
Resume file: None

## Operator Next Steps


- Phase 66 (Reference Placement & Paint Stamp) complete — next: /gsd-discuss-phase 67 → /gsd-plan-phase 67 (v2.2.1: Decal Relief & Paper Grain)
- Then v2.3.0 Studio API/MCP is Phase 68
