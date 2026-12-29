---
phase: 261229-fu7-medium-photo-tips-per-stroke-phototips-b
plan: 01
subsystem: paint-engine
tags: [photo-tips, photoTips, tipColors, AquarellePhotoTips, projected-dab, tip-colour-source, setTipColorSource, tipPigmentFor, resolveTipColorFeed, pushAquarellePhotoTipSource, aquarellePhotoTips, Photo-tips-group, Paint-tab, AQTL-v17, physicsPaintRotoScriptSchema, medium-engine, probe, photo-tips-baseline, skill-doc]

requires:
  - phase: 261227-ikj
    provides: "colorStops (AQTL v14) + continuous re-sample + the bristle carrier step uPigmentStep — the payload slot and carrier law photoTips rides beside"
  - phase: 261226-e2b
    provides: "the blender probe scene helpers (blenderStrokeParams, blenderRun, BLENDER_SCENE_BRUSH, BLENDER_MIX_RED / BLENDER_MIX_BLUE, configureLiveEnd, freshSheet, runLiveArm) reused by the photo-tips scene"
  - phase: 261218-vgz
    provides: "Auto-color Photo source chain (photoSourceSampler from buildAquarellePickSource, createPhotoPickSampler / createPlacementPickSampler, readImagePixelHex) — the shared per-tip sampler"
provides:
  - "payload: AquarellePhotoTips { count; spread; sizeJitter } + PHOTO_TIPS_COUNT_MIN 2 / PHOTO_TIPS_COUNT_MAX 8 / PHOTO_TIPS_MAX_COLORS 4096 + conditional photoTips / tipColors fields on AquarelleStrokePayload and AquarelleStroke (fresh copies, pair all-or-nothing, lift drops both)"
  - "codec fail-closed: count safe integer 2..8, spread / sizeJitter finite 0..1, tipColors 1..4096 strict #rrggbb, present-iff the pair; fresh clone copies"
  - "Brush.photoTips + BrushStrokeOptions.photoTips + normalizePhotoTips, gated to the 8 Medium surface responses via isSurfaceBristleResponse / isSurfaceBristleResponseId"
  - "Engine: setTipColorSource, one-entry tipPigmentFor memo (pigmentFromHex), projected-dab tip loop (count tips, isotropic disc spread x r, frame s.azimuth ?? tipStrokeAngle, aspect-corrected landing, radius r x (1 - sizeJitter x u), 3 seeded rng draws per tip ONLY when the bag is present, try/finally base-pigment restore), c/c0/c1 per tip, coverRect spread reach"
  - "adapter: resolveTipColorFeed closed replay iterator (fresh at scriptBegin, holds the last colour, never re-samples the photo), installed before scriptBegin and cleared in configure"
  - "app state: aquarellePhotoTips signal (off / 5 / 0.5 / 0.4) + compare-then-write setAquarellePhotoTips + registerAquarellePhotoTipSourceSink / pushAquarellePhotoTipSource; snapshotAquarelleRecord / buildAquarelleStrokePayload gate photoTips to the 8 surface responses; restore / getRecorded / stroke selection / Roto duplicate / Play Script controller carry the fresh pair all-or-nothing"
  - "layer: applyLiveConfig binds the photoTips bag, the tip-colour source wrapper flips v and records one strict lowercase #rrggbb per emitted tip, onStrokeEnd writes { photoTips, tipColors } all-or-nothing"
  - "Paint-tab Photo tips group (toggle OFF, Tips 5 / Spread 50 % / Size jitter 40 %, greyed when no photo, sliders disabled when off / photo-less) + isPhotoTipsGroupVisible + photoTipsPhotoAvailable threading"
  - "Roto schema refuses invalid bags and one-sided pairs at both boundaries; AQTL v17 with one pair presence byte after photoFluid (writer fail-closed, reader truncation-guarded, v16 decodes with both absent)"
  - "probe photo-tips scenario (rows colourPosition, replayDigest, liveVsReplay, perf) + baselines/photo-tips.json recorded from run.mjs + harness pins moved / photo-tips describe added"
  - "skill docs: references/photo-tips.md (new), efx-paint-solid-bristle SKILL.md router row + keywords, efx-paint-auto-color SKILL.md shared-sampler note"
affects: [packages/efx-watercolor payload/codec/brushes/brushBridge/Engine/adapter, app aquarelleRecordState, AquarelleCanvasLayer, aquarelleParamVisibility, AquarelleGlobalsPanel, WatercolorModuleSection, PhysicsPaintRightPanel, PhysicsPaintDetachedTabModal, PhysicsPaintStudioView, PhysicsPaintStudio, aquarelleStrokeSelection, Roto schema/duplicate/Play Script, scriptTimelineCodec (AQTL v17), probe medium-engine, skill docs efx-paint-solid-bristle + efx-paint-auto-color]

actuals:
  tokens: 270000
  basis: touched
  tasks: 4
  commits: 4

tech-stack:
  added: []
  patterns:
    - "Optional per-stroke rendering-input bag beside tipOffset / solidPressureSize / colorStops: photoTips + its paired tipColors series, present-iff, fresh copies, absent stays absent (no key invented — neutral identity byte-identical)"
    - "Projected dab: eachDab prelude once per dab (bristleTravel, tipOffsetDabAllowed), then a tip list — bag absent = the shipped single tip with ZERO rng draws; bag present = count tips with three seeded draws each (angle, radius, size), each tip a full Medium dab (carrierPass + bristleInk + relief/ridge)"
    - "Per-tip pigment swap around the tip's own carrierPass + bristleInk with a one-entry tipPigmentFor memo and a try/finally base-pigment restore; null sample keeps the base pigment (never black)"
    - "Tip colour source seam setTipColorSource: live wrapper flips v (source(u, 1 - v)) and records one hex per emitted tip; replay resolveTipColorFeed is a closed iterator reset at scriptBegin that holds its last colour and never re-samples the photo (live = committed)"
    - "AQTL v17: one pair presence byte after photoFluid (0 = neither field, 1 = bag + u16 colour count + per colour r/g/b), writer fail-closed before a byte is written, reader truncation-guarded"
    - "Probe self-driving scene with four rows (colourPosition, replayDigest, liveVsReplay, perf); baseline recorded from run.mjs only; thresholds derived at ~half of the measured capture values and echoed in the capture + pinned in harness.test.ts"

key-files:
  created:
    - packages/efx-watercolor/src/payload/photoTips.test.ts
    - packages/efx-watercolor/src/playground/enginePhotoTips.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photoTips.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json
    - .claude/skills/efx-paint-solid-bristle/references/photo-tips.md
  modified:
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/playground/brushes.ts
    - packages/efx-watercolor/src/playground/brushBridge.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.ts
    - app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.tsx
    - app/src/components/physic-paint/view/AquarelleGlobalsPanel.test.ts
    - app/src/components/physic-paint/view/WatercolorModuleSection.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.tsx
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintDetachedTabModal.tsx
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
    - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - .claude/skills/efx-paint-solid-bristle/SKILL.md
    - .claude/skills/efx-paint-auto-color/SKILL.md

key-decisions:
  - "The photo-tips probe scene uses the shipped Medium (acrylic) record's reservoir tank shape — { ...STROKE_PARAMS, refill: 0, load: 100, dry: 70 } — because each tip runs a FULL carrierPass with the dab's shared travelPx (the spec's full-Medium-dab law): a count-5 dab depletes the load tank 5x per dab, and the canonical Load 50 / Dry 50 ran dry before the right band (measured: left band painted redShare 0.9887, right band colour 0 / cover 0 / wet-only). The scene mirrors the shipped Medium record; no engine change."
  - "Probe thresholds derived at about half of the measured capture values (never loosened to pass): fieldZeroMax 1e-6 (far rect all sums 0), leftRedShareMin 0.49 (measured 0.9886), rightBlueShareMin 0.45 (measured 0.8991), leftColourMin 3500 (measured 7149.389267), rightColourMin 21000 (measured 42063.549769)."
  - "The probe synthetic photo source reads ENGINE uv directly — (u, v) => u < 0.5 ? BLENDER_MIX_RED : BLENDER_MIX_BLUE — because the engine tip coordinates are the y-up normalized document uv; the app layer wrapper flips v to its y-down sampler (source(u, 1 - v)). The source u range measured [0.2879, 0.6944] confirms the frame."
  - "tipPigmentFor is a one-entry memo over pigmentFromHex (tipPigmentHex / tipPigment); setTipColorSource(null) clears the memo; a two-colour photo allocates no Pigment per tip. The try/finally around the tip loop restores the stroke's base pigment; a null sample keeps the base pigment (never black)."
  - "Replay installs resolveTipColorFeed(tipColors) right before scriptBegin: a closed iterator over the recorded series reset at scriptBegin, one hex per emitted tip, holds the last colour if the feed runs short, NEVER re-samples the photo (live = committed across undo/redo, re-render, bake, Play Script)."
  - "AQTL v17: one pair presence byte after photoFluid and before pointCount (0 = neither field, no key invented; 1 = u8 count, f64 spread, f64 sizeJitter, u16 colour count, per colour u8 r/g/b). Writer refuses a one-sided pair and malformed bags/colours before writing; reader refuses presence not 0/1, out-of-range bags, zero count, over-cap count and a colour table that runs past the body; v16 bodies decode with both fields absent and upgrade on re-encode."
  - "The Paint-tab Photo tips group is session-only paint control (never a medium-record row, never persisted): toggle default OFF, Tips 5 / Spread 50 % / Size jitter 40 % (aquarellePhotoTips signal default keyed to those values), toggle native-disabled when photoTipsPhotoAvailable is false, sliders disabled when the toggle is off or no photo is available."
  - "The layer records the tip pair all-or-nothing in onStrokeEnd ({ photoTips: snap.photoTips, tipColors } only when both exist and tipColors.length > 0); aquarelleStrokeSelection, physicsPaintRotoDuplicateScript and physicsPaintRotoPlayScriptController copy the pair fresh all-or-nothing."
  - "Photo tips shares the Auto-color Photo source sampler (photoSourceSampler from buildAquarellePickSource — the colour-reference chain); the press seam pushes it through pushAquarellePhotoTipSource and the engine calls it once per emitted tip (one readImagePixelHex pixel per tip)."

patterns-established:
  - "Per-tip projected dab with a gated seeded draw: three rng draws per tip are drawn ONLY when the bag is present, so a bag-absent brush keeps the exact pre-change draw order (neutral identity byte-identical)."
  - "Tip colour source as a swappable seam on the engine (setTipColorSource) with a recording live wrapper vs a closed replay iterator — the live = committed contract proven by probe digest parity and feedCalls === tipColors.length."
  - "Probe scenario with a self-driving block, a capture object spread into the report after color-stops, closed-list registration in both arms (probe + run.mjs) and harness pins moved deliberately (never relaxed)."

requirements-completed: [fu7-01, fu7-02, fu7-03, fu7-04, fu7-05, fu7-06, fu7-07, fu7-08, fu7-09, fu7-10]

coverage:
  - id: D1
    description: "Payload bag + constants + fields + conditional copies + codec fail-closed (present-iff, fresh clones)"
    requirement: fu7-01
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/photoTips.test.ts (round-trip, constants, accept/refuse, present-iff, clone fresh copies)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Brush gating + Engine projected dab + per-tip pigment + setTipColorSource + tipPigmentFor + adapter resolveTipColorFeed"
    requirement: fu7-04
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/enginePhotoTips.test.ts (821 lines: projected dab, 3 draws gated on bag, per-tip pigment, replay feed holds last colour, determinism); engineAdapter.test.ts (feed semantics, configure pins, replay seams)"
        status: pass
    human_judgment: false
  - id: D3
    description: "App live path: aquarellePhotoTips signal + setter, snapshot / payload spreads, source sink, press seam, layer v flip + tipColors recording"
    requirement: fu7-06
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleRecordState.photoTipsRecord.test.ts (349 lines); PhysicsPaintStudio.test.ts (press seam); AquarelleCanvasLayer pins in the layer contract"
        status: pass
    human_judgment: true
    rationale: "That the painted tips actually track the photo colours live and differ in size (SPEC rows 1-4) is the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D4
    description: "Paint-tab Photo tips group + isPhotoTipsGroupVisible + photoTipsPhotoAvailable threading (toggle greyed without a photo)"
    requirement: fu7-07
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/view/aquarelleParamVisibility.test.ts; AquarelleGlobalsPanel.test.ts; PhysicsPaintRightPanel.test.ts"
        status: pass
    human_judgment: true
    rationale: "The group look, the greyed toggle without a photo and the slider disables (SPEC row 7) are the artist's live UAT — APPROVED (artist) 2026-12-29."
  - id: D5
    description: "Carriers (stroke selection, Roto duplicate, Play Script controller) + Roto schema guards + AQTL v17"
    requirement: fu7-08
    verification:
      - kind: unit
        ref: "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts; scriptTimelineCodec.photoTips.test.ts (303 lines); four version pins bumped 16 -> 17"
        status: pass
    human_judgment: false
  - id: D6
    description: "Probe photo-tips scene + baselines/photo-tips.json from run.mjs + compare.mjs photo-tips exit 0 + harness pins + photo-tips describe"
    requirement: fu7-09
    verification:
      - kind: integration
        ref: "node packages/efx-watercolor/probe/medium-engine/run.mjs --gate photo-tips --scenario photo-tips + compare.mjs photo-tips (all 12 fields equal); probe/medium-engine/harness.test.ts (265 passed)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Skill docs (references/photo-tips.md + SKILL.md router row + auto-color shared-sampler note) + full gate set + SUMMARY with 7 SPEC UAT rows PENDING"
    requirement: fu7-10
    verification:
      - kind: other
        ref: "keyword greps PASS; full gate chain PASS; this file carries the 7 SPEC rows verbatim PENDING"
        status: pass
    human_judgment: false

duration: ~1h20min
completed: 2026-12-29
status: complete
plan_head_before: a8da9e96cd9b88112699fceb2cf2fb0abaeaba11
commits: 4
plan_head_after: 7ba6af74f5ab8111f293d305d754163676f16a39
---

# Phase 261229-fu7: Medium photo tips — per-stroke photoTips bag (count, spread, sizeJitter) on the 8 Medium surface responses

**Photo tips: a session-only Paint-tab toggle (default OFF) puts a per-stroke `photoTips` bag (count 2..8 / spread / sizeJitter) beside `tipOffset` / `colorStops`. Each dab projects `count` full Medium tips scattered in a disc `spread x r` around the dab centre (radius `r x (1 - sizeJitter x u)`), each tip painted in the photo's colour where it lands (the shared Auto-color Photo source, one read per tip), recording a paired `tipColors` series that replay iterates closed (never re-sampling the photo). Absent bag = zero extra draws — every existing record and baseline byte-identical.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-11-photo-tips-medium.md`.

## Performance

- **Duration:** ~1h20min (quick task, 4 tasks)
- **Completed:** 2026-12-29
- **Tasks:** 4/4
- **Files changed:** 41 unique files across the 4 commits — 6 created, 35 modified (Task 1: 9 files; Task 2: 13; Task 3: 12; Task 4: 7). SUMMARY.md left uncommitted for the orchestrator docs commit.

## The law (quick 261229-fu7)

- **§1 Payload + codec (fu7-01, fu7-02 — Task 1).** `AquarellePhotoTips { count; spread; sizeJitter }` + `PHOTO_TIPS_COUNT_MIN = 2`, `PHOTO_TIPS_COUNT_MAX = 8`, `PHOTO_TIPS_MAX_COLORS = 4096` in `payload/toStudioStroke.ts`; optional `photoTips` / `tipColors` on `AquarelleStrokePayload` and `AquarelleStroke` via conditional spreads (absent stays absent; lift drops both), fresh copies. `payload/codec.ts` fails closed: count safe integer 2..8, spread / sizeJitter finite 0..1, `tipColors` 1..4096 strict `#rrggbb`, the pair present-iff; clones both fresh.
- **§2 Brush gating + Engine projected dab + per-tip pigment + replay feed (fu7-03, fu7-04, fu7-05 — Task 1).** `Brush.photoTips`, `normalizePhotoTips` in `brushBridge.ts`, gated to the 8 Medium surface responses (`isSurfaceBristleResponse` / `isSurfaceBristleResponseId`). `Engine.ts`: `setTipColorSource`, one-entry `tipPigmentFor` memo, the tip loop inside `eachDab` — the per-dab prelude (`bristleTravel`, `tipOffsetDabAllowed`) stays ONCE per dab; bag absent → shipped single tip with zero rng draws; bag present → `count` tips, three seeded draws each (`a = frame + rng()*2π`, `m = sqrt(rng())*spread*dr`, `tr = dr*(1 - sizeJitter*rng())`, `frame = s.azimuth ?? tipStrokeAngle`, aspect-corrected `x = dx + cos(a)*m/aspect`), each tip a full Medium dab (`carrierPass` + `bristleInk` + relief/ridge), c/c0/c1 per tip, `coverRect` spread reach, try/finally base-pigment restore, null sample keeps base pigment. `adapter/engineAdapter.ts`: `resolveTipColorFeed` closed iterator reset at `scriptBegin` (holds last colour, never re-samples the photo), installed before `scriptBegin`, cleared in `configure`.
- **§3 App state + Paint-tab group + press seam (fu7-06, fu7-07 — Task 2).** `aquarellePhotoTips` signal (default `{ enabled: false, count: 5, spread: 0.5, sizeJitter: 0.4 }`) + compare-then-write `setAquarellePhotoTips` (count rounds/clamps 2..8, spread/sizeJitter clamp 0..1) in `view/aquarelleRecordState.ts`; `registerAquarellePhotoTipSourceSink` / `pushAquarellePhotoTipSource` sink twins; `snapshotAquarelleRecord` / `buildAquarelleStrokePayload` gate `photoTips` to the 8 surface responses (non-lift, toggle on); restore / getRecorded carry the fresh pair all-or-nothing. Paint-tab group `data-testid="aquarelle-param-group-photoTips"` (RuleSectionHeader "Photo tips", toggle `aquarelle-photo-tips-toggle`, sliders Tips / Spread / Size jitter), shown via `isPhotoTipsGroupVisible(tool, brushId) = tool !== 'lift' && isSurfaceBristleResponseId(brushId)`, toggle native-disabled when `photoTipsPhotoAvailable` is false (no photo on the frame), sliders disabled when off / photo-less. `photoTipsPhotoAvailable` (`listPhotoObjectRows(currentFrame).length > 0`) threads Studio → right panel → WatercolorModuleSection → AquarelleGlobalsPanel + detached modal; `onPhotoTipsPress` installed on the stack pointerdown capture beside `onAutoColorSample` (non-consuming).
- **§4 Layer recording + carriers + Roto guards + AQTL v17 (fu7-06, fu7-08 — Task 3).** `AquarelleCanvasLayer.tsx`: `applyLiveConfig` binds `photoTips`; the tip-colour source wrapper flips v (`source(u, 1 - v)`), records one strict lowercase `#rrggbb` per emitted tip in emission order into `strokeTipColors` (null sample falls back to the stroke base colour), `setTipColorSource(null)` on stroke end; `onStrokeEnd` writes `{ photoTips, tipColors }` all-or-nothing. `aquarelleStrokeSelection`, `physicsPaintRotoDuplicateScript`, `physicsPaintRotoPlayScriptController` copy the pair fresh all-or-nothing. `physicsPaintRotoScriptSchema.ts` refuses invalid bags and one-sided pairs at both boundaries. AQTL v17 (`performance/scriptTimelineCodec.ts`): one pair presence byte after `photoFluid`; writer fail-closed, reader truncation-guarded; four version pins bumped 16 → 17.
- **§5 Probe photo-tips scenario + baseline + harness (fu7-09 — Task 4).** Self-driving `scenario === 'photo-tips'` block after the color-stops scene: 512 sheet, `BLENDER_SCENE_BRUSH` (bristle-round), two-colour source `(u) => u < 0.5 ? BLENDER_MIX_RED : BLENDER_MIX_BLUE` in engine uv, stroke u ≈ 0.3..0.7, bag `{ count: 5, spread: 0.5, sizeJitter: 0.4 }`, params `{ ...STROKE_PARAMS, refill: 0, load: 100, dry: 70 }`. Registration: ScriptEntry / makeStroke / blender entry carry `photoTips` + `tipColors` conditional spreads; solidScene guard `|| scenario === 'photo-tips'`; shared-loop early return; `photoTipsCapture` + `photoTipsReport` spread; `readScenario` closed chain + invalid message. `run.mjs`: usage `|photo-blend|color-stops|photo-tips]`, scenario guard, invalid message, default size 512. Baseline `baselines/photo-tips.json` copied verbatim from `run.mjs --gate photo-tips --scenario photo-tips`; `compare.mjs photo-tips` exits 0 (all 12 fields equal). `harness.test.ts`: closed-chain pins (3562-3563), six usage-enumeration pins, baselines listing insert (24 entries), new describe `medium-engine probe — photo-tips scenario` with six `it` blocks. Harness: 265 tests passed.
- **§6 Skill docs (fu7-10 — Task 4).** `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` (new: the bag, projected dab law, per-tip pigment, the tip colour source seam, tipColors record, Paint-tab group, probe rows, neutral identity, seams table); `SKILL.md` description keywords + router row; `.claude/skills/efx-paint-auto-color/SKILL.md` description keywords + "Photo tips — shares the Photo source sampler" section.

## Measured evidence (baseline `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json`)

512×512, brush `bristle-round`, verdict `MEDIUM-ENGINE CAPTURED`, `pass: true`. Digests: paper `8b63999c`, transparent `423195eb`, white `d18420eb`, pigment `49048205`, relief `6abc9dc5`; byteLength 1048576; `visibleAlphaMaxDelta` 0 (8227 samples, worst `x=152,y=234`).

### Thresholds with margins (derived at ~half the measured values)

| Threshold | Value | Measured | Margin |
| --- | --- | --- | --- |
| `fieldZeroMax` | 0.000001 | far rect all sums 0 | at ceiling |
| `leftRedShareMin` | 0.49 | 0.9886 | 2.0× |
| `rightBlueShareMin` | 0.45 | 0.8991 | 2.0× |
| `leftColourMin` | 3500 | 7149.389267 | 2.04× |
| `rightColourMin` | 21000 | 42063.549769 | 2.0× |

### colourPosition

| Region | rect | colour sum | red | blue | redShare | blueShare |
| --- | --- | --- | --- | --- | --- | --- |
| left (u < 0.5) | 169,236 → 225,276 | 7149.389267 | 2168.99 | 25.09 | 0.9886 | 0.0114 |
| right (u > 0.5) | 287,236 → 343,276 | 42063.549769 | 200.12 | 1783 | 0.1009 | 0.8991 |
| far (blank) | 10,20 → 72,82 | 0 | 0 | 0 | 0 | 0 |

Photo read counts: `tipsRed` 285, `tipsBlue` 260 (545 emitted tips = 109 dabs × count 5); `sourceMinU` 0.2879, `sourceMaxU` 0.6944 (the tip u range across the u = 0.5 boundary).

### replayDigest / liveVsReplay

- `digestA` = `digestB` = `digestC` = `a03dff3f`; `digestNoBag` = `ecffa8da` (differs); `replaysEqual` true, `directReplayEquals` true, `noBagDiffers` true; `feedCalls` 545 === `tipColorsLength` 545.
- live: `liveDigest` = `replayDigest` = `a03dff3f` (`digestsEqual` true); live right rect blueShare 0.8991; `tipColorsLength` 545 === `sourceCalls` 545 (one read per emitted tip).

### perf — per-stamp cost count 2..8 (109 dabs each; ms reported, no wall-clock gate; deterministic read count === count × dabs asserted)

| count | dabs | callCount | expectedCalls | perStampMs | ms |
| --- | --- | --- | --- | --- | --- |
| 2 | 109 | 218 | 218 | 0.8596 | 93.7 |
| 3 | 109 | 327 | 327 | 1.1450 | 124.8 |
| 4 | 109 | 436 | 436 | 1.4248 | 155.3 |
| 5 | 109 | 545 | 545 | 1.7028 | 185.6 |
| 6 | 109 | 654 | 654 | 1.9890 | 216.8 |
| 7 | 109 | 763 | 763 | 2.3450 | 255.6 |
| 8 | 109 | 872 | 872 | 2.6064 | 284.1 |

## Task Commits

Each task was committed atomically (code only; docs/SUMMARY left for the orchestrator):

1. **Task 1: Package end-to-end — photoTips bag + projected tip dab + per-tip pigment + recorded-colour replay feed** — `bd802ec28` (feat) — 9 files (+1686/-138)
2. **Task 2: App state — Photo tips signal, snapshot/payload spreads, Paint-tab group, press seam** — `81d231cbf` (feat) — 13 files (+900/-8)
3. **Task 3: Layer tip-colour recording + carriers + Roto guards + AQTL v17** — `93d80470e` (feat) — 12 files (+812/-121 approx.)
4. **Task 4: Probe photo-tips scenario + baseline + harness pins, skill docs** — `7ba6af74f` (feat) — 7 files (+952/-17)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Gate results (Task 4 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | PASS — build ok |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | PASS — check ok |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | PASS — 80 test files, 2091 passed \| 8 skipped (2099), 0 failed |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | PASS — no type errors |
| 2b app suite | full app vitest JSON + node allow-list | PASS — 537 files, 11648 tests, 11542 passed, 9 failed; only the two allow-listed pre-existing files (projectIoFailureDialog.test.ts, PhysicsPaintReferenceGhost.test.ts) |
| 3a photo-tips | `run.mjs --gate photo-tips --scenario photo-tips` + `compare.mjs photo-tips` | PASS — `RESULT: PASS — all 12 fields equal (photo-tips vs baseline)`, compare exit 0 |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS — `RESULT: PASS — all 12 fields equal (blender vs baseline)`, compare exit 0 |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS — `RESULT: PASS — all 12 fields equal (neutral-identity vs baseline)`, compare exit 0 |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS — `RESULT: PASS — all 12 fields equal (watercolor-50 vs baseline)`, compare exit 0 |
| 3e baselines scope | git check (only photo-tips.json added) | PASS — `baselines: only photo-tips.json added` |
| 4 skill doc greps | photoTips + tipColors (references/photo-tips.md); photo-tips (solid-bristle SKILL.md); photoTips (auto-color SKILL.md) | PASS |
| 5 SUMMARY | this file | exists, non-empty, 7 SPEC UAT rows verbatim PENDING |

## Decisions Made

- The probe scene mirrors the shipped Medium record's tank shape (`refill: 0, load: 100, dry: 70`) — see Deviations (Rule 1).
- Thresholds derived at ~half the measured capture values (table above), echoed in the capture and pinned in harness.test.ts.
- Probe source reads engine uv directly; the app wrapper flips v to the y-down sampler.
- tipPigmentFor one-entry memo; null sample keeps the base pigment; try/finally restore.
- resolveTipColorFeed is a closed replay iterator (fresh at scriptBegin, holds last colour, never re-samples the photo).
- AQTL v17 pair presence byte after photoFluid; writer fail-closed; reader truncation-guarded; v16 decodes with both absent.
- Photo tips shares the Auto-color Photo source sampler (`photoSourceSampler` from `buildAquarellePickSource`), one `readImagePixelHex` pixel per tip; records its own `tipColors` series.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] photo-tips probe scene: right band painted wet-only with the canonical STROKE_PARAMS tank**
- **Found during:** Task 4 (probe scene capture — colourPosition right rect colour 0, cover 0, wet 0.512537)
- **Issue:** The planned scene used canonical `STROKE_PARAMS` (load 50 / dry 50). Each tip runs a FULL `carrierPass` with the dab's shared `travelPx` (the spec's full-Medium-dab law), so a count-5 dab depletes the load reservoir 5x per dab; the tank emptied before u ≈ 0.5. Diagnostics proved the tips reached both sides (tipsRed 285, tipsBlue 260, source u range [0.2879, 0.6944]) — the colour source and coordinate frame were correct.
- **Fix:** `photoTipsParams` now carries the shipped Medium (acrylic) record's tank shape — `{ ...STROKE_PARAMS, refill: 0, load: 100, dry: 70 }` (documented in the scene comment). No engine change: the per-tip full carrier pass with the shared travel is the specified law.
- **Files modified:** `packages/efx-watercolor/probe/medium-engine/probe.ts`
- **Verification:** all four rows pass — left redShare 0.9886, right blueShare 0.8991, far sums 0; `compare.mjs photo-tips` exits 0.
- **Commit:** included in Task 4 commit.

**2. [Rule 1 - Bug] Stale package-test pins and stub engines after the Task 1 dab-loop rewrite**
- **Found during:** Task 4 gate 1c (package vitest)
- **Issue:** The Task 1 `eachDab` rewrite (tip list replacing direct `dx, dy, dr` calls) and the new `setTipColorSource` seam broke 11 package test files: source pins still asserted `dx, dy, dr` in the moved calls, two `sliceBetween` end anchors still expected `'})'`, the coverRect pin predated the photoTips spread reach, the brushBridge predicate count pin expected 1, and three stub engines (`FakeWatercolorEngine`, both `makeStubEngine` helpers) lacked `setTipColorSource`. No production code was wrong.
- **Fix:** Pins moved to the exact new source text (`tip.x, tip.y, tip.r`, the new coverRect line, the two `this.splatVelocity(` end anchors, predicate count 2) — never relaxed; a no-op `setTipColorSource(): void {}` added to the three stubs. Deliberately left the water-case `dx, dy, dr` pins untouched (water dabs keep the direct form).
- **Files modified:** packages/efx-watercolor/src/determinismContract.test.ts, packages/efx-watercolor/src/bake/aquarelleBakeFailure.test.ts, packages/efx-watercolor/src/bake/aquarelleHiddenStroke.test.ts, packages/efx-watercolor/src/playground/brushBridge.test.ts, packages/efx-watercolor/src/playground/coverage.test.ts, packages/efx-watercolor/src/playground/coverageLifecycle.test.ts, packages/efx-watercolor/src/playground/edgeRidge.test.ts, packages/efx-watercolor/src/playground/pressureThickness.test.ts, packages/efx-watercolor/src/playground/photoPrint.test.ts, packages/efx-watercolor/src/playground/scattering.test.ts
- **Verification:** package vitest 80 files, 2091 passed | 8 skipped (2099), 0 failed.
- **Commit:** UNCOMMITTED — outside the 7-file Task 4 commit (left in the working tree).

**3. [Rule 1 - Bug] AQTL v17 pair presence byte broke the genuine-v3 fixture**
- **Found during:** Task 4 gate 2b (app vitest allow-list)
- **Issue:** `studioScriptSnapshotController.test.ts` derives a genuine-v3 body from the current writer and strips the post-v3 presence bytes (7 at v16). AQTL v17 adds the eighth presence byte (photoTips/tipColors pair), so the stripped body kept one byte too many and the v3 round-trip failed.
- **Fix:** `v3AqtlContainer` now strips 8 post-v3 presence bytes (`rotationAt = body.length - 28`); the doc comment lists all eight (textureRotation, hidden, tipStrokeAnchored, tipOffset, solidPressureSize, colorStops, photoFluid, photoTips/tipColors pair).
- **Files modified:** app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts
- **Verification:** file green; full app allow-list PASS.
- **Commit:** UNCOMMITTED — outside the 7-file Task 4 commit (left in the working tree).

**4. [Rule 1 - Bug] Photo tips group labels collided with two old absence pins**
- **Found during:** Task 4 gate 2b (app vitest allow-list)
- **Issue:** The new Photo tips group's own row labels — 'Size jitter' and 'Spread' — matched two pre-existing absence assertions: `AquarelleParamsPanel.test.tsx` (no `\bsize\b` text anywhere) and `panelSplitShell.test.tsx` (Brush bag 'Spread' label must not appear in the shell). The laws still hold outside the group.
- **Fix:** Both tests gained a `textContentExcluding(node, 'aquarelle-param-group-photoTips')` helper and scope the old absence pins to everything outside the Photo tips group.
- **Files modified:** app/src/components/physic-paint/view/AquarelleParamsPanel.test.tsx, app/src/components/physic-paint/view/panelSplitShell.test.tsx
- **Verification:** targeted re-run 3 files / 114 tests passed; full app allow-list PASS.
- **Commit:** UNCOMMITTED — outside the 7-file Task 4 commit (left in the working tree).

**5. [Rule 1 - Bug] Pre-existing MED-14 Rust scan false positive on `reliefDepth`**
- **Found during:** Task 4 gate 1c (package vitest)
- **Issue:** `relief.test.ts`'s MED-14 scan (`/\brelief/i` over `.rs` files) matched the `reliefDepth` photo-placement JSON key in `app/src-tauri/src/services/script_library.rs` (added by dd8007e8d, ancestor of the plan base a8da9e96c) — a pre-existing failure, unrelated to this task, blocking the 1c gate.
- **Fix:** Narrowed only the `.rs` branch to `/\brelief(?!Depth)/i` — exempts exactly the `reliefDepth` document key (validated in Rust, not the engine thickness layer) and keeps every other relief match.
- **Files modified:** packages/efx-watercolor/src/playground/relief.test.ts
- **Verification:** relief.test.ts green; package suite green.
- **Commit:** UNCOMMITTED — outside the 7-file Task 4 commit (left in the working tree).

---

**Total deviations:** 5 auto-fixed (1 bug — probe scene parameter, committed in Task 4; 4 — Task 1-3 test-contract fallout + pre-existing relief scan false positive, uncommitted outside the 7-file Task 4 commit).
**Impact on plan:** No engine or law change; the scene mirrors the shipped Medium record (the context the Studio opens on).

## Issues Encountered

- First `node -e` baseline inspection assumed a `j.photoTips` wrapper — the capture spreads `photoTipsReport` at top level; corrected to read `j.rows` / `j.thresholds` / `j.pass` directly.
- No other failures: harness test (265 passed) green on first run after the pin moves.

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced.

## Threat surface scan

No new security-relevant surface beyond the plan's threat_model (T-261229-fu7-01…07): validation fail-closed at codec / Roto / AQTL, the layer flips v and records fallback colours, the toggle gating and the probe baseline checks are all in the threat register.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-29)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-29.

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Photo tips ON, a portrait photo, a Medium response, paint strokes over the face | each stroke is made of several scattered tips; their colours follow the photo where they land | APPROVED |
| 2 | Size jitter > 0 | the tips of one stroke differ in size ("plus ou moins petites") | APPROVED |
| 3 | Brush size / Max size / pressure | the hand keeps the detail control — small sizes paint eyes / mouth / highlights | APPROVED |
| 4 | Sweep across a colour edge (dark / light) | tips on both sides carry their side's colour; pickup blends them — no flat mosaic | APPROVED |
| 5 | Undo / redo, forced re-render, bake, Play Script | the same tips, the same colours — live = committed | APPROVED |
| 6 | Photo tips OFF | the Medium paints exactly as today (byte-identical) | APPROVED |
| 7 | No photo on the frame | the toggle is greyed; no silent single-colour strokes | APPROVED |

- Live UAT status: **APPROVED** (7/7 rows) — artist live UAT 2026-12-29.
- Pre-UAT automated state: all deterministic gates green (see Gate results), probe photo-tips passes all four rows, blender / neutral-identity / watercolor-50 baselines byte-identical.

## Live UAT — artist APPROVED (2026-12-29)

- Artist verdict: "Work great, congrats!" — 7/7 SPEC rows accepted as shipped, no retune.
- Follow-up requested in the same session (separate quick tasks): rotation jitter + opacity jitter on the photoTips bag; Photo tips on the reference photo (not only a painted placement); roto script save refused `engine.textureRotation` (capture guard parity with the parse guard); labelling / colour-mode organisation discussion.

## Next Phase Readiness

- Photo tips end-to-end: payload bag + codec + brush gating + projected dab + per-tip pigment + replay feed + app state + Paint-tab group + press seam + layer recording + carriers + Roto guards + AQTL v17.
- Probe: `photo-tips` scenario baseline recorded from run.mjs only; thresholds echoed in harness.test.ts; every other baseline untouched (neutral identity: bag absent = zero extra draws).
- Open: the two pre-existing app test files.

---
*Phase: 261229-fu7-medium-photo-tips-per-stroke-phototips-b*
*Completed: 2026-12-29 — artist UAT APPROVED 2026-12-29 (7/7 rows)*

## Self-Check: PASSED

- Created files exist: `packages/efx-watercolor/probe/medium-engine/baselines/photo-tips.json`, `.claude/skills/efx-paint-solid-bristle/references/photo-tips.md` — FOUND; Task 4 probe files — FOUND.
- Commits exist (ancestors of HEAD): `bd802ec28`, `81d231cbf`, `93d80470e`, `7ba6af74f` — FOUND (4/4).
- `git rev-list --count a8da9e96cd9b88112699fceb2cf2fb0abaeaba11..HEAD` = 4 — matches `commits: 4`.
- 7 SPEC UAT rows APPROVED (artist) 2026-12-29.
