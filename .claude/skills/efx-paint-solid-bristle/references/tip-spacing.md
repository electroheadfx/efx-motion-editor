# Tip spacing — Projection | Brush | Spray (tipOffset)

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
