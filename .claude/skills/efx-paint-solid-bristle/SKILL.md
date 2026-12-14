---
name: efx-paint-solid-bristle
description: EFX paint Solid Bristle (Medium) response — bristle-solid, Solid paint (bristle-solid-paint) and the EIGHT shared surface responses (bristle-round/Gouache, acrylic, impasto-soft, impasto-hard, chalk, fiber-soft, solid, solid-paint; Pen 1B excluded), the study surface law with the per-pixel marker and the Emboss-driven single amplitude, the three bundled study tips, the stroke-anchored deterministic tip sampler with the live Tip blur / Sampling / Motion blur rows, the Tip spacing law (quick 261213-tpo; rev 5 UAT-approved 2026-12-13: the Paint tab OPENS on a full-width three-mode GROUP band, equal-thirds buttons — Projection (0 = ONE dab per stroke) | Brush (1 = the shipped tip stream, Sampling applies; the default until the response says otherwise) | Spray (N > 1 = one whole-footprint impression every N DOCUMENT PIXELS of travel, the engine's `tipOffsetDabAllowed` dab schedule; the slider starts at 1 and caps at the working canvas extent, 1080p → 1920); the selected button reads orange; the offset gather's tipMask stamps the WHOLE tip in the DAB frame, never an arc chip, offset 1 never compiled so shipped bytes are identical; mode/step are session per-response labels beside the recorded u16 tipOffset, and the record gate writes 0 / N per response; offset corner twin warp), the 14-value SolidTuning DOCUMENT-persisted bag (optional `solidTuning` document member, exact-member fail-closed parse, canonical revision term, ONE clamped writer, coalesced one-entry gesture; the session signal is only the engine projection) and its panel, the artist-approved DYNAMIC SIZE pressure law (Pressure size 0..500, default 200: the footprint grows with REAL pen pressure above the Size-set base — 10 px + 200 → 210 px at full pressure — while a mouse/trackpad adds nothing), and the stable stroke heading law (`tipHeading.ts`: the tip frame holds its angle/curvature below the minimum travelled distance so a slow jittery draw never fans; the hover cursor ring reads the same law — preview = render), and the corner tip law (2026-12-11 artist UAT: the span foreshorten in BOTH surface gather arms, the live-only look-ahead held-dab buffer, corner COMMIT + queue-position MITER — seal, never a stamp burst, zero added draw latency — and the corner tip noise fade, TIP_CORNER_FADE_BAND = 0.12, corner-only gather permutation). Keywords: Solid Bristle, Medium, bristle-solid, surface response, shared surface engine, study tip, tip sampler, motif, surface marker, SolidTuning, SolidTuning persistence, solidTuning document member, setDocumentSolidTuning, tuning signature, coalesceTuningGesture, tuningCacheTerm, Pressure size, dynamic size, pen pressure, Tip blur, Sampling, Motion blur, Tip offset, tip period, offset gather permutation, stamp mode, one dab per stroke, tipOffset, Pen 1B, gouache round, impasto, chalk, fiber-soft, brush tip, stable stroke heading, slow draw, tip rotation, tip frame, cursor ring, preview = render, tipHeading, curvature floor, net-chord, corner, corner tip law, apex fan, span foreshorten, corner commit, miter, corner tip fade, TIP_CORNER_FADE_BAND, look-ahead hold, held dab, frameK, holdArc, fan at apex, block at corner, no slowdown. Load before touching the Solid Bristle response, its engine predicates, its tuning bag, the pressure/size law, the tip heading law, or the Render tab's Brush & tip rows.
---

# EFX Paint — Solid Bristle (the Medium response, shipped 2026-12-07/08; shared engine since 2026-12-09)

Part of the `efx-studio-paint` family (load the router for the one dab law and
the debugging discipline). `Skill("efx-paint-edge-layer")` governs the edge
layer every bristle response shares; `Skill("efx-paint-emboss-light")` governs
the shading the surface law builds on.

`bristle-solid` is the Medium group's eighth response: `BRUSH_PRESETS` group
`acrylic`, right before `bristle-solid-paint` (with `pen` last) — id in
`BRISTLE_RESPONSE_IDS`, sharing `ACRYLIC_RESPONSE_PHYSICS`. Landing bag: size
120 px, grain 35, load 43, pickup 100, dry 0, feather noise 5 / falloff 100,
fiber warp 50 (line/cells/value 0), emboss 1, edgeBlur 0, `textureId` =
`wc/default-brush-011`.
Solid paint (`bristle-solid-paint`, the ninth response) is the same physics +
landing bag duplicated with the `Knife-paint-001` tip
(`wc/default-knife-paint-001`); the Solid family id set `SOLID_RESPONSE_IDS`
(bristles.ts) gates both the pressure-size law and the pressure-free film
(quick 261214, artist UAT 2026-12-14). The preset stays PRESSURE-INVARIANT like the study
(`pressureSize` 0; the ink concentration and film are pressure-free). The
artist's 2026-12-09 decision (quick 261209-ndg, second design) adds a REAL
dynamic size on top: the Render tab's **Pressure size** row (0..500 px,
default 200) GROWS the Solid Bristle footprint with real pen pressure —
`solidPressureRadius(brushId, amount, pressure, docHeight) = (amount/2) ·
clamp01(pressure) / docHeight` — so at full pressure the painted diameter is
the Size-set base + `amount` px (10 px base + 200 → 210 px), linearly below
it; a mouse/trackpad (no pen pressure) adds exactly 0 and paints the base.
Every other response id adds 0, and the preset exponent stays 0. The engine
adds it LAST into `brushRadius` from the sample's REAL pressure (never the
simulated speed pressure — the Stroke carries `sizePr` from raw sample
`p >= 0`); the app cursor ring reads the SAME package export
(`aquarelleFootprintFor`). The px scale is the host-fed working height
(`Engine.setWorkingHeight` — the live layer feeds `aquarelleWorkingHeight`,
the bake adapter feeds its document height, so live = committed). The
downward taper and the saturated 0..100/0..400 variants were rejected live —
low pressure must never paint below the Size-set base. Artist UAT APPROVED
2026-12-09. Never add another pressure term to the concentration or the film
without an artist decision.

**THE SHARED ENGINE RULE (quicks 261209-fze + 261209-hck, artist UAT
2026-12-09).** All EIGHT surface bristle responses — `BRISTLE_RESPONSE_IDS`
minus `pen`: bristle-round, bristle-acrylic, bristle-impasto-soft,
bristle-impasto-hard, bristle-chalk, bristle-fiber-soft, bristle-solid,
bristle-solid-paint — paint
through the ONE engine described in this section: the surface gather
permutation, the stroke-anchored tip sampler (the study arm only for the study
crops; the shared non-study arc branch for every other bound tip), the
per-texel surface marker, the Emboss-driven surface display and the three live
rows (Tip blur / Sampling / Motion blur). Routing is the closed predicate
`isSurfaceBristleResponse` (brushes.ts), derived as `BRISTLE_RESPONSE_IDS`
minus `pen`; the Engine consults it at exactly EIGHT sites (motionLayerActive,
mergeStrokeLayer pass 4, gatherProgram surface selection, bristleInk stamp,
drawDisplay solidPick, drawDisplay uSolidLive, the trace look-ahead hold gate,
the tip-offset dab schedule `tipOffsetDabAllowed`) and keeps the family
predicate `isBristleResponse` at three sites (edge-layer gate + the two
carrier gates) — both counts are pinned in tests. NEVER fork the gather law per brush; per-brush
identity comes from BRUSH_PRESETS (physics, tip, feather/fiber row values, its
own Emboss row as the surface amplitude). `solidFilm` (`SOLID_RESPONSE_IDS.has(b.id)`
— Solid Bristle + Solid paint) keeps the Solid family identity law
(pressure-free film + fixed `SOLID_EMBOSS_REFERENCE` relief), and the study
arm (`uTipStudyRibbon`) stays `isStudyTipTexture`-keyed so only the three
study crops sample the study branch.

**Pen 1B exception (artist decision 2026-12-09).** `pen` stays a full bristle
response (carrier, physics, relief, edge layer) but is EXCLUDED from the
surface routing: its fine-edge identity does not need the surface features,
and the shared routing measured +40 % bake on it (159 → 222 ms; 164 ms after
the exclusion, byte-identical to its shipped pre-share look). Do not re-add
`pen` to the surface set without an artist decision.

**Bundled study tips.** `wc/default-bristle-solid` (the artist's bristle-01
crop), `-02` and `-03` are 512² R8 masks derived deterministically
from the artist's square crops of the spike-012 demo tip (the committed
derivation reproduces them byte-identically). Provenance: artist-authorized
crops; the redistribution licence is a release gate. Every bundled/imported
mask is a full 512² square — the study sampler reads the whole U/V square: no
used-U fraction, no stamp-aspect constant.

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

**Tip spacing (quick 261213-tpo; rev 5 = the artist's UI ruling, UAT-approved
2026-12-13: the TOP of the Paint tool tab is a full-width three-mode GROUP
band — `Projection | Brush | Spray` — equal-thirds buttons, the selected one
orange, and Brush is the default until the response says otherwise; only
Spray reveals its pitch slider, which starts at 1 so the artist ramps up
from the shipped look; the slider's ceiling is the working canvas extent, so
1080p reads 1..1920).** A recorded per-response BRUSH setting (`tipOffset`
on the brush record / stroke payload / AQTL v7 — never a SolidTuning field;
written only for surface bristle responses at a value that is not the shipped
1; the recorded value is the ONE number — the mode is a session label and
never reaches the record). One extra sampler permutation
(`STUDY_TIP_MASK_OFFSET` = the shipped mask text with ONLY its `tipMask`
body replaced by the whole-tip dab-frame read) draws whenever
`isSurfaceBristleResponse` and `tipOffset !== 1` (`gatherProgram`), with an
offset corner twin (`warmOffsetCornerSurfaceGather`) so a corner-sealed
offset dab never selects the shipped corner bytes. The SPACING is the
engine's dab schedule, not a shader mask:

- **Spray (offset N > 1) — STEP mode: one whole-footprint impression every
  `tipOffset` DOCUMENT PIXELS of stroke travel** (`tipOffsetDabAllowed` in
  `stamp()`: the first dab always stamps, then each dab banks
  `bristleTravel` px until the pitch completes — doc px is the artist's unit;
  the slider's canvas-sized ceiling and the 1920-at-1080p request). Each
  surviving dab stamps the WHOLE tip in the DAB frame (aspect squash, uAxis,
  `tipTap` so Tip blur still pre-filters) — never a stroke-arc chip slice,
  never a stretched chip; the dry remainder is simply no dab (carrier
  included). The landing ramp binds to 1.35 half-widths on every offset
  gather so the first impression is not zeroed by `uStrokeDistPx`.
- **Brush (offset 1) — the shipped stream: never compiled.** The Engine short-circuits to
  the shipped gather, so shipped/offset-1 bytes are identical by
  construction; Sampling (the Render row) keeps its shipped meaning here.
- **Projection (offset 0) — stamp mode: exactly ONE dab per stroke.** The
  first-contact impression through the same offset permutation (whole tip in
  the DAB frame); every later dab is suppressed in `trace()` while the path,
  the record and the heading law advance, the look-ahead hold is disabled,
  and a replay stamps exactly once.

Mode/step state: `aquarelleTipOffsetMode` + `aquarelleTipOffsetStep` (session,
per response — captured/restored beside `tipOffset` in the response AND tool
memory, so a Brush round-trip never loses the step; the signal default is
`brush`, i.e. offset 1, so a response that never touched the switch opens on
Brush). The RECORD gate (`snapshotAquarelleRecord`) takes the active mode:
Projection writes 0, Spray its pitch, Brush nothing (absent = 1) — per
response, for painting with any surface response
(`aquarelleRecordState.tipOffsetRecord.test.ts`). Non-surface brushes and
Pen 1B never take the offset permutation.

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

**Corner tip law (2026-12-11, artist UAT approved; commits f6d9c4db2 /
642f07328 / ccc2af713).** Every turn FORESHORTENS and soft-closes the tip — no
fan, no block, no wedge — and never costs draw speed. One chain across the
surface gather, in this order:

- **Span foreshorten, BOTH arms.** Study arm AND the shared non-study arc
  branch, after the v mapping and before the mask read:
  `float span = 0.5 / (1.0 + abs(uTipCurvature) * uRadius); if (abs(v - 0.5) > span) return 0.0;`
  plus the world-across cull `float vw = qs.x * 0.5 + 0.5; if (abs(vw - 0.5) > span) return 0.0;`.
  Identity at zero turn (span 0.5 = the shipped v domain), never widens, no
  tunable constant. Imported chips take the non-study branch — a study-arm-only
  law is a regression for imported tips (the artist's `wc/custom-3b37d3880638`).
- **Look-ahead held-dab buffer (live only).** Live pointer stamps on a surface
  bristle response with a bound chip hold every dab inside the trace's tail
  footprint (one hold arc) with a snapshot of its stamp inputs and queue-time
  frame (`frameAngle` / `frameK` / `holdArc`); ROLLED flushes the prefix whose
  own footprint of travel has elapsed (quiet identity), ALL at rest / end /
  end-cap. Scripted feeds (`SCRIPT_POINTER`) NEVER hold — replay/bake/export
  are byte-identical by construction.
- **Corner COMMIT — seal, never burst.** The corner gate is the heading law's
  own clamp saturation (micro: `|turned| >= curvatureLimit * chord`; trusted
  trace: the net chord). A crossing stamps NOTHING: it SEALS every pending dab
  to the crossing frame and the ordinary rolled cadence drains them. A one-tick
  flush of the whole queue empties the pipeline — it reads as a 5-10 tick
  freeze then burst at the 2nd/3rd bend (the artist's "slowdown"). Zero added
  latency is a hard gate (stamp/held/flush series tick-identical on quiet paths).
- **MITER.** Sealed dabs take their share of the turn by queue position: the
  oldest keeps its queue-time angle, the newest takes the crossing angle,
  shortest-arc between; `frameK` = the crossing's saturated clamp on every
  sealed dab. One crossing frame for all sealed dabs unions into a RECTANGULAR
  block at very large brushes / very angular corners — the miter is the block
  fix.
- **Corner tip noise fade.** Corner-sealed dabs stamp dose 1 into a CORNER-ONLY
  gather permutation that dissolves the chip's along-ends with the Feather law's
  three-scale `cloudMix` (document-anchored, deterministic — no Math.random, no
  per-dab hash; `strokeRandomForMutationId` is app-side only):
  `endD = min(fract(u), 1.0 - fract(u)); fray = smoothstep(0, uTipCornerBand, endD + (cloudMix(css) - 0.5) * 2.0 * uTipCornerBand); t2 *= mix(1.0, fray, uTipCornerFade);`
  Multiply only; dose 0 = exact identity; `TIP_CORNER_FADE_BAND = 0.12`
  (bristles.ts, the artist-picked medium at UAT). The fade text exists ONLY in
  the corner variant, so shipped/neutral and scripted gathers stay byte-identical
  by construction; corner programs compile lazily at first dose > 0 and are
  pre-warmed at the first live surface trace — never in a bake engine.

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

**Live tuning (quick 261207-hnq; document-persisted since quick 261213-tpo
L6).** `SolidTuning` (14 values) is the paint-layer DOCUMENT's optional
`solidTuning` member: absent ≡ the package `DEFAULT_SOLID_TUNING` (the shipped
calibration renders identically with no member), a present bag is an
exact-member fail-closed record validated to `SOLID_TUNING_BANDS`, and the
canonical revision carries a `solidTuning:` term whenever the member exists —
so a tuning edit rotates the revision and every cache key riding it (the
coordinator's `tuningCacheTerm`). The ONE writer `setDocumentSolidTuning`
clamps each field to its band, falls a non-finite value back to the default,
and returns `null` for a revision-identical write. A tuning drag parks its
FIRST descriptor and the release boundary coalesces the span through
`coalesceTuningGesture` (canonical `solidTuningSignature`) into ONE ledger
entry + ONE relight — the light gesture's exact law (64-18).
`aquarelleSolidTuning` is only the ENGINE's session projection: hydrated from
the document at Studio mount and after undo/redo (the sync diff requests the
single-flight relight), mirrored on every per-move write.
`AquarelleCanvasLayer` feeds the bag to `Engine.setSolidTuning` and the
working height to `Engine.setWorkingHeight` every tick; the setter
compare-gates the repaint. The floating Settings sheet's Medium panel exposes
Film scale / Relief height / Shade lift / Cavity / Gloss, Along stretch / Tip
alpha low / high, Paper depth / Body grain; the Render tab exposes Pressure
size first, then the three sampler rows (linear over SOLID_TUNING_BANDS; live
on every surface response, the first row scaling the Solid Bristle footprint
only — Pen 1B keeps its pre-share path). Both panels' rows are
document-driven props (change + commit), never signal writers. The watercolor
panel stays watercolor-only.

## Seams and files

| Concern | File |
| --- | --- |
| Solid Bristle response / sampler / surface | `brushes.ts` (`bristle-solid`, `SOLID_TIP_TEXTURE_ID`, `BRISTLE_RESPONSE_IDS`, the `SOLID_*` constants, `SolidTuning`/`DEFAULT_SOLID_TUNING`/`SOLID_TUNING_BANDS`), `shaders.ts` (`STUDY_TIP_MASK`, `tipTap`, `displaySurfaceFS`/`displaySurfaceLayerFS`, the study block), `Engine.ts` (`surfaceLaw`, the marker target, `setSolidTuning`, `setWorkingHeight`, the `drawDisplay` surface binds), `bristles.ts` (`solidPressureRadius`, `SOLID_PRESSURE_SIZE`/`_MAX`), `surfaceLaw.test.ts`, `solidTuning.test.ts`, `solidMotif.test.ts`, `solidMarker.test.ts` |
| The dynamic-size pressure law | `bristles.ts` (`solidPressureRadius`), `Engine.ts` (the `brushRadius` addition + `Stroke.sizePr` from raw sample `p >= 0` + `setWorkingHeight`), `AquarelleCanvasLayer.tsx` (per-tick `setSolidTuning` + `setWorkingHeight`, the cursor `sizePressure`/`docHeight`), `aquarelleFootprint.ts` (`solidPressureRadius` import, `AquarelleFootprintInput.pressureSize`/`sizePressure`/`docHeight`, `cursorSizePressure`), `engineAdapter.ts` (the bake feeds `setWorkingHeight(height)`) |
| Bundled study tips | `app/src/assets/brush-tips/bristle-solid{,-02,-03}.mask` + `manifest.json`, the committed derivation script, `builtinBrushTips.test.ts` |
| Corner tip law (span / look-ahead hold / commit / miter / fade) | `shaders.ts` (the span + world-across culls in both surface arms; the corner gather permutation `uTipCornerFade`/`uTipCornerBand`), `Engine.ts` (`flushHeldDabs` ROLLED/ALL/COMMIT, the held queue `frameK`/`holdArc`, per-sealed-dab `tipCornerFade`, lazy corner-program compile + live-trace pre-warm), `bristles.ts` (`TIP_CORNER_FADE_BAND`), `lookaheadStampBuffer.test.ts`, `studyTipForeshorten.test.ts` |
| Tip spacing (quick 261213-tpo rev 5, UAT approved 2026-12-13) | `brushes.ts` (`tipOffset`), `brushBridge.ts` (`TIP_OFFSET_MAX`, the 0..u16 normaliser), `shaders.ts` (`STUDY_TIP_MASK_OFFSET`: the whole-tip dab-frame `tipMask`), `Engine.ts` (`gatherProgram` offset selection + `warmOffsetSurfaceGather`/`warmOffsetCornerSurfaceGather`, `tipOffsetDabAllowed` in `stamp()` — the px dab schedule, stamp-mode suppression in `trace`, `stampDistPx`), `brushBridge.ts`/`engineAdapter.ts` (record → `brush.tipOffset`), `aquarelleRecordState.ts` (`aquarelleTipOffset` + `aquarelleTipOffsetMode`/`aquarelleTipOffsetStep`, the record gate in `snapshotAquarelleRecord`, `aquarelleWorkingWidth`/`aquarelleWorkingHeight`), `view/TipOffsetRow.tsx` (Projection \| Brush \| Spray switch in a full-width group band, equal-thirds buttons + orange active + the Spray-only slider, min 1, max = the working canvas extent; default mode `brush`) mounted FIRST in `PhysicsPaintRightPanel.tsx`'s Paint tab, AQTL `scriptTimelineCodec.ts` (presence byte + u16 value), `engineTipOffset.test.ts`, `aquarelleRecordState.tipOffsetRecord.test.ts`, probe `medium-engine` |
| Medium Settings sheet (tool-aware) | `RightPanelSettingsTab.tsx` (watercolor `BrushResponsePanel` / brush-medium `MediumSettingsPanel`, null otherwise), `MediumSettingsPanel.tsx` (ten tuning rows, all document-driven props), `RightPanelLightTab.tsx` (Pressure size / Tip blur / Sampling / Motion blur — document-driven props), `PhysicsPaintRightPanel.tsx`/`PhysicsPaintDetachedTabModal.tsx`/`PhysicsPaintSettingsModal.tsx` (the `solidTuning` / `onSolidTuningChange` / `onSolidTuningCommit` threading), `efxPaintDocument.ts`/`efxPaintDocumentParsers.ts`/`efxPaintDocumentRevision.ts` + `efxPaintStore.ts` (`solidTuning` member, exact-member parse, revision term, `setDocumentSolidTuning`), `documentLightGesture.ts` (`coalesceTuningGesture`), `useRotoFramePersistenceCoordinator.ts` (`tuningCacheTerm`), `aquarelleRecordState.ts` (`aquarelleSolidTuning` — the engine's session projection ONLY) |

## Verification gates

- Solid Bristle laws: `pnpm --dir packages/efx-watercolor exec vitest run
  src/playground/surfaceLaw.test.ts src/playground/solidTuning.test.ts
  src/playground/solidMotif.test.ts src/playground/solidMarker.test.ts
  src/playground/tipHeading.test.ts src/playground/engineTipHeading.test.ts` plus
  `node packages/efx-watercolor/probe/medium-engine/tipLaw.mjs` on both
  sampler paths — mixed-sheet isolation, marker coverage tracks the paint
  mark, Emboss 0 exactly flat and monotone above, the 261203-h8x bars, one
  motif per path/size/direction (no phase, pressure-free), determinism. Live
  rows approved 2026-12-07/08: the study read, the bundled tips, the Medium
  panel rows repaint live (tuning is session-only, defaults remain the
  recoverable bag)
- Dynamic size (UAT approved 2026-12-09): at Pressure size 0 the footprint is
  byte-identical; a mouse/trackpad always paints the Size-set base; a pen at
  full pressure paints base + row px; the cursor ring grows with the same law
  and the same working-height scale; live = committed at the default 200
- Corner tip law (UAT approved 2026-12-11): `pnpm --dir packages/efx-watercolor
  exec vitest run src/playground/lookaheadStampBuffer.test.ts
  src/playground/studyTipForeshorten.test.ts`; probe: fan bar 0 beyond-band ink
  at 40/90/150/200 px, quiet-path pigment byte identity, stamp/held/flush
  series tick-identical, scripted bake sha unchanged; live UAT on the artist's
  imported chip at ps200: no fan/block/wedge AND no draw slowdown
- Tip spacing (quick 261213-tpo, UAT approved 2026-12-13): `pnpm --dir
  packages/efx-watercolor exec vitest run
  src/playground/engineTipOffset.test.ts` plus `pnpm --dir app exec vitest run
  src/components/physic-paint/view/aquarelleRecordState.tipOffsetRecord.test.ts`
  — offset 1 (Brush) is never compiled and paints byte-identical to shipped;
  Spray N > 1 stamps one WHOLE-tip impression per N DOCUMENT PIXELS of travel
  (`tipOffsetDabAllowed`; first contact always stamps, the chip is never
  stretched); Projection (0) stamps exactly one dab per stroke (live and
  replay); the corner-offset twin never selects shipped corner bytes; the
  record gate writes 0 / N per response and nothing for Brush or Pen 1B
- Solid Tuning persistence (quick 261213-tpo L6): `pnpm --dir app exec vitest
  run src/efx-paint/document/paintDocumentSolidTuning.test.ts
  src/components/physic-paint/engine/documentLightGesture.test.ts
  src/components/physic-paint/hooks/useRotoFramePersistenceCoordinator.test.ts`
  — absent ≡ default parse identity, exact-member fail-closed, clamp +
  revision-idempotent writer, one ledger entry per gesture, the tuning cache
  term at all three revision sites
- Surface routing counts stay pinned (six `isSurfaceBristleResponse` sites,
  three `isBristleResponse` sites; `pen` excluded)
- A probe scene for the touched surface through the real engine, plus a live
  UAT row naming the exact surface (live / committed / re-render).
