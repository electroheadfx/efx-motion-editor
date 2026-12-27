---
phase: 261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au
plan: 01
subsystem: paint-engine
tags: [auto-color, continuous-resample, colorStops, pigStep, pendingSampleCount, resolveStrokeColorFeed, AQTL-v14, roto-schema, probe, medium-engine, skill-doc]

requires:
  - phase: 261217-lze
    provides: "the press-time auto-color law: aquarelleAutoColorEnabled / GridPx / Source, sampleAquarelleStackColorGrid, buildAquarellePickSource, handleAquarelleAutoColorSample (press capture seam)"
  - phase: 261111-wd6
    provides: "the per-sample pigment channel: resolveStrokeColors, scriptBegin / scriptMove pigment args, feedDueSample, pigmentAt ramp"
  - phase: 261227-e2b
    provides: "the probe helpers (blenderEntry, blenderRun, blenderRectSums, blenderMixColumnSplit, configureLiveEnd) and the photo-blend scene idiom"
provides:
  - "AquarelleColorStop { i, color } + optional per-stroke engine.colorStops: payload type + toStudioStroke conditional fresh copy; codec isValidColorStops fail-closed validation + cloneStrokeForWire fresh copy"
  - "Engine pigStep hold-step: scriptBegin 12th / scriptMove 9th trailing pigmentStep arg, advanceSample 'if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; } else { ... }', public pendingSampleCount()"
  - "adapter resolveStrokeColorFeed(stroke, pts): per-sample Pigment[] + step=true for colorStops strokes without anchors; anchors / no stops / null base keep the old path"
  - "autoColorResamplePx pref (default 0, band 0..200 CSS px, normalizeAutoColorResamplePx, persisted load/save) + aquarelleAutoColorResamplePx signal + setAquarelleAutoColorResamplePx + autoColorResampleDue"
  - "Re-sample SliderStepper row in the Auto-color mini dropdown (label 'Re-sample', ariaLabel 'Auto-color re-sample distance', persists on commit, never closes the menu)"
  - "capture-phase pointermove seam (onAutoColorMoveSample / onAutoColorStrokeEnd) + Studio handleAquarelleAutoColorMoveSample (full guard set, distance gate, re-anchor before sampling, press-frozen pick source, synchronous handleActiveColorChanged + setForeground + pushAquarelleLivePigment + pushAquarelleColorStop)"
  - "layer colorStops recording (stop index = Math.max(0, (samples?.length ?? 0) - engine.pendingSampleCount()), same-index replace, same-colour skip, press base colour) + registerAquarelleColorStopSink / pushAquarelleColorStop sinks + carriers (duplicate, PlayScript fallback, stroke selection, getRecordedAquarellePayload, restoreAquarelleRecordTimeline)"
  - "Roto schema engine.colorStops rule at both boundaries + AQTL v14 (presence byte, u16 count, per-stop u32 i + rgb; reads v3..v14; v13 upgrades on re-encode)"
  - "color-stops probe scenario (rows segmentColour / replayDigest / liveVsReplay) + baselines/color-stops.json recorded from run.mjs only; blender / neutral-identity / watercolor-50 baselines byte-identical"
  - "efx-paint-auto-color SKILL.md + references/auto-color.md document the continuous re-sample law"
affects: [efx-paint-auto-color skill, medium-engine probe, app physic-paint view/engine/roto/performance]

actuals:
  tokens: 55677
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Optional per-stroke colour timeline (colorStops [{ i, color }]) riding the existing payload → codec → Roto → AQTL → replay-feed chain; the base colour stays the press-sampled colour and stops override from their index on; absent stays absent"
    - "Capture-phase pointermove seam sibling of the press capture: distance-gated by a pure helper (autoColorResampleDue), press-frozen pick source, no preventDefault / stopPropagation / setPointerCapture"
    - "Stop index = drained sample count (__samples.length - engine.pendingSampleCount()); the move seam runs before the engine's pointermove so the queued sample index is exact; same-index replace, same-colour skip"
    - "Engine pigStep hold-step law: a step sample sets pigFrom = pigTo = q.pig (no 261111-wd6 ramp) so live = committed; a probe live-swap arm proves digest parity with replay"
    - "AQTL presence-byte extension (v14): presence 0 costs one byte and invents no key; decoder reads v3..v14 and upgrades a v13 body on re-encode"
    - "Fail-closed validation duplicated at the three boundaries (payload codec, Roto script schema both sites, AQTL encoder/decoder): non-empty, safe integer i >= 0, /^#[0-9a-fA-F]{6}$/, strictly ascending i"

key-files:
  created:
    - packages/efx-watercolor/src/payload/colorStops.test.ts
    - packages/efx-watercolor/src/playground/engineScriptPigment.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts
    - packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json
  modified:
    - packages/efx-watercolor/src/payload/toStudioStroke.ts
    - packages/efx-watercolor/src/payload/codec.ts
    - packages/efx-watercolor/src/playground/Engine.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.ts
    - packages/efx-watercolor/src/adapter/engineAdapter.test.ts
    - packages/efx-watercolor/src/playground/relief.test.ts
    - packages/efx-watercolor/probe/medium-engine/probe.ts
    - packages/efx-watercolor/probe/medium-engine/run.mjs
    - packages/efx-watercolor/probe/medium-engine/harness.test.ts
    - app/src/lib/paintPreferences.ts
    - app/src/lib/paintPreferences.autoColor.test.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.ts
    - app/src/components/physic-paint/view/aquarelleAutoColor.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx
    - app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts
    - app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts
    - app/src/components/physic-paint/view/aquarelleColorPicker.test.ts
    - app/src/components/physic-paint/view/aquarelleRecordState.ts
    - app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx
    - app/src/components/physic-paint/view/aquarelleStrokeSelection.ts
    - app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.tsx
    - app/src/components/physic-paint/PhysicsPaintStudio.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts
    - app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts
    - app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts
    - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
    - app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts
    - .claude/skills/efx-paint-auto-color/SKILL.md
    - .claude/skills/efx-paint-auto-color/references/auto-color.md

key-decisions:
  - "colorStops is an optional per-stroke payload field present only when re-sampled; the base color stays the press-sampled colour and stops override from their index on; absent stays absent; Re-sample 0 = the press-only law byte-identical."
  - "Stop index = Math.max(0, (samples?.length ?? 0) - engine.pendingSampleCount()) — the engine queue is a suffix of __samples, so the drained count is the index of the first sample that will paint in the new pigment; the capture-phase move seam runs before the engine's pointermove so the queued sample's index is exact; a same-index re-sample replaces the stop (pop then push); a same colour (case-insensitive) is skipped; the press base colour is captured through the live pigment sink before painting."
  - "The pick source is built ONCE at press and frozen in autoColorFrozenRef when resamplePx > 0 (one exportCanvas per stroke, never per move); DOM layers composite live; both refs are cleared at pointerup / pointercancel and at stroke end."
  - "The anchor re-sets BEFORE sampling: a null sample keeps the current colour (never black) and still re-anchors; the move seam never preventDefaults, stops propagation, captures the pointer or writes colour state on a null sample."
  - "pigStep hold-step law in advanceSample: if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; } else { s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null; } — replay matches the live hard swap (probe liveVsReplay row digest-equal)."
  - "resolveStrokeColorFeed: colorStops without anchors resolves a per-sample Pigment[] (sample i takes the latest stop with stop.i <= i, else base) with step true; anchors or no stops keep resolveStrokeColors with step false; a null base fails closed ({ colors: null, step: false })."
  - "AQTL v14: one presence byte per stroke after solidPressureSize and before pointCount (presence 0 costs one byte and invents no key); decoder reads v3..v14, a v13 body decodes with no colorStops and upgrades on re-encode; encoder refuses malformed stop lists before writing; decoder refuses presence not 0/1, zero count, a table that runs past the body (invalid-count) and non-ascending i (invalid-value)."
  - "Probe thresholds sit at ~half the measured evidence (never loosened); the baseline is recorded from run.mjs only; only baselines/color-stops.json is added; every other baseline stays byte-identical."

patterns-established:
  - "An optional per-stroke colour timeline carried through the existing payload → codec → Roto → AQTL → replay-feed chain with fresh-copy carriers at every re-projection seam (duplicate, PlayScript fallback, stroke selection, recorded payload, leave-reopen restore)."
  - "A capture-phase move seam sibling of the press capture: distance-gated by a pure helper, press-frozen pick source, re-anchor before sampling, no preventDefault / stopPropagation / capture."
  - "The engine's queued-sample count (pendingSampleCount) offset from __samples.length as the exact first-sample index painted in the new pigment."
  - "A step-hold pigment law (pigStep) for hard live colour swaps, proven live = committed by a scripted live-swap probe arm digest-equal to replay."

requirements-completed: [ikj-01, ikj-02, ikj-03, ikj-04, ikj-05, ikj-06, ikj-07, ikj-08]

coverage:
  - id: D1
    description: "autoColorResamplePx pref (default 0, band 0..200 CSS px, normalize, persisted load/save) + aquarelleAutoColor signal/setter/hydration/persistence + Re-sample SliderStepper menu row + tests"
    requirement: ikj-01
    verification:
      - kind: unit
        ref: "app/src/lib/paintPreferences.autoColor.test.ts; app/src/components/physic-paint/view/aquarelleAutoColor.test.ts; app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts (Re-sample row)"
        status: pass
    human_judgment: true
    rationale: "That the Re-sample row shows and persists in the Auto-color menu and that turning Auto-color OFF stops all sampling is SPEC acceptance row 8 — APPROVED (artist) 2026-12-27."
  - id: D2
    description: "capture-phase pointermove seam + autoColorResampleDue distance gate + full guard set + view props (onAutoColorMoveSample / onAutoColorStrokeEnd) + Studio test pins"
    requirement: ikj-02
    verification:
      - kind: unit
        ref: "aquarelleAutoColor.test.ts (autoColorResampleDue truth table); PhysicsPaintStudio.test.ts (move-handler guards, due gate, re-anchor, frozen literals, pushAquarelleColorStop); aquarelleColorPicker.test.ts (count pins)"
        status: pass
    human_judgment: true
    rationale: "That sweeping the pen across two colour areas changes the colour by segments (row 1) and that the colour follows the grid average under the pointer (row 4) is live UAT — rows 1 and 4 APPROVED (artist) 2026-12-27."
  - id: D3
    description: "press-frozen pick source ref (autoColorFrozenRef) + autoColorAnchorRef + stroke-end clear"
    requirement: ikj-03
    verification:
      - kind: unit
        ref: "PhysicsPaintStudio.test.ts (press-slice freeze lines, stroke-end handler, frozen.photoSourceSampler); PhysicsPaintStudioView.tsx onPointerUpCapture / onPointerCancelCapture (component pins in PhysicsPaintStudio.test.ts)"
        status: pass
    human_judgment: true
    rationale: "That the stroke never samples its own paint and that Re-sample 0 leaves today's press-only behaviour untouched (row 2) is live UAT — APPROVED (artist) 2026-12-27."
  - id: D4
    description: "synchronous live pigment switch per successful re-sample (handleActiveColorChanged + paintStore.setForeground + pushAquarelleLivePigment + pushAquarelleColorStop)"
    requirement: ikj-04
    verification:
      - kind: unit
        ref: "PhysicsPaintStudio.test.ts move-handler literals; probe liveVsReplay row (live swap digest == replay digest)"
        status: pass
    human_judgment: true
    rationale: "That a successful re-sample swaps the live pigment mid-stroke and that a null sample keeps the colour (never black — row 3) is visible in live UAT (rows 1, 3, 4) — APPROVED (artist) 2026-12-27."
  - id: D5
    description: "colorStops record (layer stop index + press base colour), payload type + toStudioStroke, codec validation + clone, Roto schema both sites, AQTL v14, carriers (incl. leave-reopen restoreAquarelleRecordTimeline), sink twins, tests"
    requirement: ikj-05
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/payload/colorStops.test.ts; app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts; physicsPaintRotoScriptSchema.test.ts; app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts"
        status: pass
      - kind: integration
        ref: "probe color-stops row replayDigest (stops digest 32675d53, no-stops control 4fd40422)"
        status: pass
    human_judgment: true
    rationale: "That undo / redo, leave-reopen, forced re-render and Play Script bake replay the exact colour segments (row 6) and that a non-continuous stroke records no stops with every existing law byte-identical (row 7) is live UAT — rows 6 and 7 APPROVED (artist) 2026-12-27; the codec/Roto/AQTL round-trips and refusals are pinned automatically."
  - id: D6
    description: "resolveStrokeColorFeed + Engine pigStep hold-step + pendingSampleCount + adapter feed + tests"
    requirement: ikj-06
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/src/playground/engineScriptPigment.test.ts; packages/efx-watercolor/src/adapter/engineAdapter.test.ts (resolveStrokeColorFeed describe)"
        status: pass
      - kind: integration
        ref: "probe color-stops rows replayDigest (replays equal 32675d53) and liveVsReplay (live digest == replay digest 32675d53)"
        status: pass
    human_judgment: false
  - id: D7
    description: "color-stops probe scenario + baselines/color-stops.json (recorded from run.mjs only) + harness pins + neutral identity (blender / neutral-identity / watercolor-50 baselines byte-identical)"
    requirement: ikj-07
    verification:
      - kind: unit
        ref: "packages/efx-watercolor/probe/medium-engine/harness.test.ts (color-stops describe; pins moved at 3562, 3563, 3941, 4143, 4184, 4415, 4646, 4715)"
        status: pass
      - kind: integration
        ref: "compare.mjs color-stops / blender / neutral-identity / watercolor-50 PASS; baselines git status only color-stops.json added"
        status: pass
    human_judgment: false
  - id: D8
    description: "skill docs (SKILL.md + references/auto-color.md) + full gate set green + SUMMARY.md with the 8 SPEC UAT rows PENDING"
    requirement: ikj-08
    verification:
      - kind: integration
        ref: "Task 3 automated chain (package build/check/vitest, app tsc + vitest allow-list, 4 probe compares, baselines check, skill greps, SUMMARY greps)"
        status: pass
    human_judgment: true
    rationale: "The 8 SPEC acceptance rows are the artist's live UAT; automated gates are green and all 8 live rows are APPROVED (artist) 2026-12-27 (see the Live UAT table)."

duration: 34min
completed: 2026-12-27
status: complete
uat: approved
uat_approved: 2026-12-27
plan_head_before: 0b893486984c3255ea9972cc3872d58495c0030c
plan_head_after: 497a4b23b6c0de60047c6e94fed450ad0c96f732
commits: 3
---

# Phase 261227-ikj: Auto-color continuous re-sample (SPECS/v2.2.1/GSD-QUICK-PROMPT-10-auto-color-continuous.md)

**Auto-color gains an opt-in continuous re-sample: a persisted `autoColorResamplePx` pref (default 0 = the press-only law, byte-identical) drives a capture-phase pointermove seam that re-samples the press-frozen pick source every N CSS px, swaps the live pigment synchronously and records per-stroke `colorStops`; replay/bake hold the colour step via `pigStep` (live = committed), validated fail-closed at the payload codec, the Roto schema and AQTL v14; a color-stops probe proves segment colour, replayability and live-vs-replay digest parity; skills document the law.**

Contract: `SPECS/v2.2.1/GSD-QUICK-PROMPT-10-auto-color-continuous.md` (read specs v2.2.1, Quick 10).

## Performance

- **Duration:** 34 min (quick task)
- **Started:** 2026-12-27T13:23:42Z
- **Completed:** 2026-12-27T13:57:28Z
- **Tasks:** 3
- **Files changed:** 40 across the 3 task commits (35 modified, 5 created) — 8 package files (Task 1), 26 app files (Task 2), 6 probe/doc/baseline files (Task 3); SUMMARY left for the orchestrator docs commit.

## The law (quick 261227-ikj)

_Initial delivery record — the UAT rounds below amended §2/§3/§5/§6/§8: `pigStep` retired for the one ramp law, coalesced seam, colour merge, painted-placement pick. The skill docs hold the final law._

- **§1 Payload + codec (Task 1).** `packages/efx-watercolor/src/payload/toStudioStroke.ts`: `export interface AquarelleColorStop { i: number; color: string }` (`i` = the 0-based sample index into `points` where the colour begins; `color` = strict `#rrggbb`; strictly ascending `i`, non-empty when present; absent on a press-only stroke). `colorStops?: readonly AquarelleColorStop[]` on `AquarelleStrokePayload` and `AquarelleStroke` after `solidPressureSize`; `toStudioStroke` conditionally copies a fresh array (`s.colorStops !== undefined && s.colorStops.length > 0 ? { colorStops: s.colorStops.map((stop) => ({ i: stop.i, color: stop.color })) } : {}`). `codec.ts`: module-private `isValidColorStops` (array, length 1..0xffff, each entry a record with safe integer `i >= 0`, `color` matching `/^#[0-9a-fA-F]{6}$/`, strictly ascending `i`); `isStrokeShape` refuses a present invalid `colorStops`; `cloneStrokeForWire` returns a fresh copy (never an alias).
- **§2 Engine hold-step + pendingSampleCount (Task 1).** `Engine.ts`: the Sample gains `pigStep?: boolean`; `scriptBegin` takes a 12th trailing `pigmentStep = false` and `scriptMove` a 9th trailing `pigmentStep = false`, each queue push spreading `...(pigmentStep ? { pigStep: true } : {})`; public `pendingSampleCount(): number { return this.queue.length; }` (the queued-but-not-yet-drained samples — the stop-index seam); `advanceSample` holds the step: `if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; } else { s.pigFrom = s.pigTo; s.pigTo = q.pig ?? null; }` — a step sample paints the whole segment in its own colour (no 261111-wd6 ramp), matching the live hard swap.
- **§3 Adapter per-sample feed (Task 1).** `engineAdapter.ts`: `StrokeColorFeed { colors: Pigment[] | null; step: boolean }` and pure `resolveStrokeColorFeed(stroke, pts)` — no stops → `resolveStrokeColors` (step false, anchors path untouched); anchors + stops → the anchors path (step false); null base with stops → fail closed `{ colors: null, step: false }`; otherwise per-sample `Pigment[]` where sample `i` takes the latest stop with `stop.i <= i` else the base, with `step: true`. Active state gains `colorStep`; the three activation sites (`applyStroke` / `renderAllStrokes` / `renderPartialStrokes`) store `feed.colors` + `feed.step`; `feedDueSample` passes `pigmentStep` as the trailing argument of `scriptBegin` / `scriptMove`.
- **§4 Pref + Re-sample row (Task 2).** `paintPreferences.ts`: `AUTO_COLOR_RESAMPLE_PX_DEFAULT = 0`, `AUTO_COLOR_RESAMPLE_PX_MAX = 200`, key `autoColorResamplePx`, `normalizeAutoColorResamplePx` (finite number → round clamp 0..200; bad → default 0), `AutoColorPreferences.resamplePx` loaded by `loadAutoColorPreferences` and written by `saveAutoColorPreferences`. `aquarelleAutoColor.ts`: `aquarelleAutoColorResamplePx` signal, compare-then-write `setAquarelleAutoColorResamplePx`, hydration + persistence, and the pure `autoColorResampleDue(anchor, point, resamplePx) = resamplePx > 0 && anchor !== null && Math.hypot(point.x - anchor.x, point.y - anchor.y) >= resamplePx`. `PhysicsPaintAutoColorButton.tsx`: one `SliderStepper` after the Canvas/Photo row — `label="Re-sample"`, min 0, max 200, step 1, precision 0, `ariaLabel="Auto-color re-sample distance"`, `disabled={disabled}`, `onChange` → setter, `onCommit` → `persistAquarelleAutoColor()`; no menu close on change or commit.
- **§5 Capture seam + move handler + frozen pick + anchor (Task 2).** `PhysicsPaintStudioView.tsx`: on the stack div owning `onPointerDownCapture`, adds `onPointerMoveCapture` → `props.onAutoColorMoveSample?.(event, currentTarget)`, `onPointerUpCapture` / `onPointerCancelCapture` → `props.onAutoColorStrokeEnd?.()` (never preventDefault / stopPropagation / setPointerCapture). `PhysicsPaintStudio.tsx`: `autoColorFrozenRef` + `autoColorAnchorRef` refs; the press handler freezes `buildAquarellePickSource()` into `autoColorFrozenRef` (only when `resamplePx > 0`) and sets the anchor to the press point; new `handleAquarelleAutoColorMoveSample` with the guard order (Auto-color ON, `resamplePx > 0`, frozen + anchor non-null, `(event.buttons & 1) === 1`, not Select mode, not playing, not lift / pen-eraser, not vector pen, `autoColorResampleDue`), re-anchors BEFORE sampling, effective source (photo → canvas when the frame has no photo placement), samples `sampleAquarelleStackColorGrid` over the frozen pick source, and on a non-null hex calls `handleActiveColorChanged`, `paintStore.setForeground`, `pushAquarelleLivePigment`, `pushAquarelleColorStop`; `handleAquarelleAutoColorStrokeEnd` clears both refs; the view memo + resolved props wire both handlers.
- **§6 Layer stop recording + sinks + carriers (Task 2).** `aquarelleRecordState.ts`: `AquarelleColorStopSink`, `registerAquarelleColorStopSink` (last registration wins), `pushAquarelleColorStop`; `getRecordedAquarellePayload` conditionally copies a fresh `colorStops`; `restoreAquarelleRecordTimeline` copies `engine.colorStops` into the rebuilt stroke (leave-reopen replays the segments). `AquarelleCanvasLayer.tsx`: the live pigment sink now records `pendingPressColor` while not painting and still calls the ONE `engine.setPigment(pigmentFromHex(hex))`; the color-stop sink computes `stopIndex = Math.max(0, (samples?.length ?? 0) - engine.pendingSampleCount())`, skips a same colour (case-insensitive), replaces a same-index stop (pop then push), pushes `{ i: stopIndex, color: hex }`; `onStrokeSample` captures the press base colour on the first sample; `onStrokeEnd` records `color: stops.length > 0 && baseColor !== null ? baseColor : colorRef.current` and spreads `...(stops.length > 0 ? { colorStops: stops } : {})`; cleanup unregisters the sink. Carriers: `aquarelleStrokeSelection.ts`, `physicsPaintRotoDuplicateScript.ts`, `physicsPaintRotoPlayScriptController.ts` each copy `colorStops` fresh.
- **§7 AQTL v14 + Roto schema (Task 2).** `scriptTimelineCodec.ts`: `SCRIPT_TIMELINE_BINARY_VERSION = 14`, read set 3..14; the encoder writes a colorStops presence byte after `solidPressureSize` and before `pointCount` (validates the whole field fail-closed first, `invalid-value`), then u16 count + per stop u32 `i`, u8 r, u8 g, u8 b; the decoder reads the presence when version ≥ 14, refuses a zero count / a table past the body (`invalid-count`) / non-ascending `i` (`invalid-value`), formats lowercase `#rrggbb`; a v13 body decodes with no `colorStops` and re-encodes to v14. `physicsPaintRotoScriptSchema.ts`: the same present-rule at both boundaries (`describeEngineRefusal` returns `'engine.colorStops'`; the boolean guard returns false); absent stays valid.
- **§8 Probe + baseline (Task 3).** `probe.ts` gains the `color-stops` scenario: `engine.setSolidTuning({ pressureSize: 0 })`; 17-sample `blenderRun(BLENDER_ROW_Y, 0.3, 0.7, 1, 17)`; `stopsEntry` = `blenderEntry` tool `'brush'`, color `BLENDER_MIX_RED`, `blenderStrokeParams({ size: 12, emboss: 0 })`, `mutationId: BLENDER_MUTATION_BASE + 0x90`, `colorStops: [{ i: 8, color: BLENDER_MIX_BLUE }]`; `noStopsEntry` same mutation/points/params without stops; helpers `freshSheet()`, `settleAll()`, `rectUV(u0, v0, u1, v1)`, `colorStopsRegion(rect)` (sums via `blenderRectSums`, split via `blenderMixColumnSplit`), `liveDigest()` = `digestCanvas(engine.exportCanvas('transparent', true, true)).digest`, `blankAllZero(region)`. Rects: left u 0.33–0.44 / v 0.46–0.54, right u 0.56–0.67 / v 0.46–0.54, far u 0.02–0.14 / v 0.04–0.16. Rows: `segmentColour` (left red-dominant, right blue-dominant, far all zero), `replayDigest` (two equal fresh-sheet replays; a no-stops control differs), `liveVsReplay` (scripted live-swap arm — `configureLiveEnd`, `scriptBegin`, per-sample `live.queue.push` with `setPigment(pigmentFromHex(BLENDER_MIX_BLUE))` at i = 8 — digest-equal to replay and right rect blue-dominant). `colorStopsCapture` / `colorStopsReport` spread into the result; shared loop and `readScenario` skip it; `registerProbeTip` untouched. `run.mjs`: usage comment, usage string `...|photo-blend|color-stops]`, `scenarioRaw` guard, invalid-scenario message, `if (scenarioRaw === 'color-stops' && sizeRaw === undefined) size = 512`. `baselines/color-stops.json` recorded from `run.mjs` only; `compare.mjs` unchanged (the generic gate path reads the scenario's own `pass`).
- **§9 Skill docs (Task 3).** `.claude/skills/efx-paint-auto-color/SKILL.md`: frontmatter keywords (`continuous re-sample`, `autoColorResamplePx`, `autoColorResampleDue`, `colorStops`, `pushAquarelleColorStop`, `registerAquarelleColorStopSink`, `pendingSampleCount`, `resolveStrokeColorFeed`, `pigStep`), new `## Continuous re-sample (quick 261227-ikj)` section (pref, Re-sample row, capture seam, distance gate + re-anchor, press-frozen pick source, four synchronous calls, conditional `colorStops`, `resolveStrokeColorFeed` + `pigStep`, probe, validation boundaries), Seams table rows extended (`PhysicsPaintAutoColorButton.tsx`, Continuous re-sample, payload + replay, probe, Tests). `.claude/skills/efx-paint-auto-color/references/auto-color.md`: new `## Continuous re-sample (quick 261227-ikj)` section (prefs pair, state signal/setter/due helper, capture seams, Studio move handler + frozen pick + anchor + stop sink, three-boundary validation, per-sample pigment replay + `pigStep` quote, probe scene), Persistence extended (`autoColorResamplePx`, `normalizeAutoColorResamplePx`), UAT history line appended (live UAT PENDING).

## Task Commits

Each task was committed atomically:

1. **Task 1: Package end-to-end — colorStops payload → Engine hold-step + pendingSampleCount → adapter colour feed (two-colour replay)** - `c5dcd52bf` (feat) — toStudioStroke.ts, codec.ts, colorStops.test.ts (new), Engine.ts, engineScriptPigment.test.ts (new), engineAdapter.ts, engineAdapter.test.ts, relief.test.ts (+615/-14)
2. **Task 2: App live path — resample preference + Re-sample menu row, capture-phase move seam with the frozen pick source, layer stop recording, colorStops carriers + Roto guard + AQTL v14** - `e97a65beb` (feat) — 26 app files incl. paintPreferences.ts/.autoColor.test.ts, aquarelleAutoColor.ts/.test.ts, PhysicsPaintAutoColorButton.tsx/.test.ts, PhysicsPaintStudioView.tsx, PhysicsPaintStudio.tsx/.test.ts, AquarelleCanvasLayer.tsx, aquarelleRecordState.ts/.colorStopsRecord.test.ts (new), aquarelleStrokeSelection.ts, scriptTimelineCodec.ts/.colorStops.test.ts (new)/.test.ts/.photo.test.ts, studioScriptSnapshotCodec.test.ts, studioScriptSnapshotController.test.ts, physicsPaintRotoScriptSchema.ts/.test.ts, physicsPaintRotoDuplicateScript.ts, physicsPaintRotoPlayScriptController.ts, PhysicsPaintPalette.test.ts, PhysicsPaintRightPanel.test.ts, aquarelleColorPicker.test.ts (+1277/-168)
3. **Task 3: Probe color-stops scenario + baseline, harness pins, skill docs** - `497a4b23b` (feat) — probe.ts, run.mjs, harness.test.ts, baselines/color-stops.json (new), SKILL.md, references/auto-color.md (+618/-20)

**Plan metadata:** SUMMARY.md left uncommitted — the orchestrator handles the docs commit (quick task: ROADMAP.md / STATE.md not updated by this executor).

## Files Created/Modified

- `packages/efx-watercolor/src/payload/toStudioStroke.ts` — `AquarelleColorStop` interface; `colorStops?` on `AquarelleStrokePayload` / `AquarelleStroke`; `toStudioStroke` conditional fresh copy.
- `packages/efx-watercolor/src/payload/codec.ts` — `isValidColorStops` fail-closed rule; `isStrokeShape` refuses present invalid stops; `cloneStrokeForWire` fresh copy.
- `packages/efx-watercolor/src/payload/colorStops.test.ts` (new) — toStudioStroke copy/omit, codec accept/refuse, round-trip, clone freshness (+198).
- `packages/efx-watercolor/src/playground/Engine.ts` — `pigStep` on Sample; `scriptBegin` 12th / `scriptMove` 9th trailing `pigmentStep`; `pendingSampleCount()`; `advanceSample` hold-step branch.
- `packages/efx-watercolor/src/playground/engineScriptPigment.test.ts` (new) — pigStep queue pins, pendingSampleCount, source pin of the two branches, `pigmentAt` from === to hold (+163).
- `packages/efx-watercolor/src/adapter/engineAdapter.ts` — `StrokeColorFeed`, `resolveStrokeColorFeed`, `colorStep` active state + three activation sites, `feedDueSample` trailing `pigmentStep`.
- `packages/efx-watercolor/src/adapter/engineAdapter.test.ts` — new `resolveStrokeColorFeed` describe (+87).
- `packages/efx-watercolor/src/playground/relief.test.ts` — `scriptBegin` signature pin moved to carry the 12th `pigmentStep` parameter (Deviation 3).
- `packages/efx-watercolor/probe/medium-engine/probe.ts` — color-stops scenario block (17507), `colorStopsCapture` (13393) / `colorStopsReport` (18219) / spread (18266), `AquarelleColorStop` import, `ScriptEntry` + `blenderEntry` `colorStops?` (905 / 10186) + conditional spreads (957 / 10196), `solidScene` includes it (12780), shared-loop skip (17732), `readScenario` guard tail + message (18370 / 18377), thresholds table.
- `packages/efx-watercolor/probe/medium-engine/run.mjs` — usage comment (391), usage string (423), scenario guard (497), message (499), 512 default sheet line (661–662).
- `packages/efx-watercolor/probe/medium-engine/harness.test.ts` — pins moved (see Pins moved); new `describe('medium-engine probe — color-stops scenario', ...)` at 4825 (5 tests); baselines list 23 entries.
- `packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json` (new) — recorded from `run.mjs` only: `pass: true`, 3 rows, thresholds (table below).
- `app/src/lib/paintPreferences.ts` — `AUTO_COLOR_RESAMPLE_PX_DEFAULT` / `_MAX`, `autoColorResamplePx` key, `normalizeAutoColorResamplePx`, `AutoColorPreferences.resamplePx` load/save.
- `app/src/lib/paintPreferences.autoColor.test.ts` — fixtures gain `resamplePx`; missing-key → 0; round-trip 60; normalization cases.
- `app/src/components/physic-paint/view/aquarelleAutoColor.ts` — `aquarelleAutoColorResamplePx` signal, compare-then-write setter, hydration/persistence, `autoColorResampleDue`.
- `app/src/components/physic-paint/view/aquarelleAutoColor.test.ts` — prefs fixtures, signal default/compare-then-write/hydrate/persist, due truth table.
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` — Re-sample `SliderStepper` row (`ariaLabel="Auto-color re-sample distance"`, persists on commit, never closes the menu).
- `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts` — Re-sample row pins (label, value, min 0, max 200, step 1, disabled, onChange sets + no save + menu open, onCommit persists, menuButtons count 5).
- `app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts`, `PhysicsPaintRightPanel.test.ts`, `aquarelleColorPicker.test.ts` — prefs fixtures gain `resamplePx: 0`; wiring count pins bumped (4 literals 1 → 2) + `photoSampler: frozen.photoSourceSampler,` pin.
- `app/src/components/physic-paint/view/aquarelleRecordState.ts` — color-stop sink twins, `getRecordedAquarellePayload` fresh copy, `restoreAquarelleRecordTimeline` colorStops carry.
- `app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts` (new) — sink twins, payload copy, layer + record-state source pins, restore round-trip (+223).
- `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx` — `onAutoColorMoveSample` / `onAutoColorStrokeEnd` props + capture handlers (move / up / cancel).
- `app/src/components/physic-paint/view/aquarelleStrokeSelection.ts` — duplicate-stroke colorStops fresh copy.
- `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` — color-stop sink registration (stop index from `pendingSampleCount`), press base colour capture, `onStrokeEnd` conditional `colorStops` + base colour, cleanup.
- `app/src/components/physic-paint/PhysicsPaintStudio.tsx` — refs, press freeze, `handleAquarelleAutoColorMoveSample`, `handleAquarelleAutoColorStrokeEnd`, memo + resolved props wiring.
- `app/src/components/physic-paint/PhysicsPaintStudio.test.ts` — view seam pins, move-handler pins (guards, due gate, re-anchor, frozen literals, `pushAquarelleColorStop`), press freeze lines, stroke-end handler, memo wiring.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` — `SCRIPT_TIMELINE_BINARY_VERSION = 14`, read set 3..14, presence byte + table encode, decode v3..v14, engine literal conditional spread.
- `app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts` (new) — v14 round-trip, byte order, encoder refusals, decoder refusals (presence, zero count, truncated, non-ascending), v13 upgrade, JSON round-trip (+221).
- `app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts`, `.photo.test.ts`, `studioScriptSnapshotCodec.test.ts`, `snapshot/studioScriptSnapshotController.test.ts` — version pins 14 + byte-length pins (+1 byte per stroke).
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` — `engine.colorStops` rule at both boundaries (`describeEngineRefusal` + boolean guard).
- `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts` — accept/refuse at both boundaries; non-safe-integer fixture (`Number.MAX_SAFE_INTEGER + 1`, Deviation 2) (+92).
- `app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts`, `physicsPaintRotoPlayScriptController.ts` — colorStops fresh copies.
- `.claude/skills/efx-paint-auto-color/SKILL.md` — keywords + `## Continuous re-sample (quick 261227-ikj)` + Seams table (122 lines).
- `.claude/skills/efx-paint-auto-color/references/auto-color.md` — `## Continuous re-sample (quick 261227-ikj)` + Persistence + UAT history (178 lines).

## Pins moved

- `harness.test.ts`: `readScenario` exclusion-chain pins at 3562 (PROBE) / 3563 (RUN); usage list pins at 3941, 4143, 4184, 4415, 4715 (`...|photo-blend|color-stops]`); baselines list at 4646 (`'color-stops.json',` between `'bristle-wet-1080.json'` and `'cover-advect.json'`, 23 entries); new color-stops describe at 4825 (registration literals over PROBE / RUN, baseline shape, `thresholds` toEqual, evidence assertions; 5 tests).
- `probe.ts`: `readonly colorStops?: readonly AquarelleColorStop[]` (905 ScriptEntry, 10186 blenderEntry options); conditional spread (957, 10196); `|| scenario === 'color-stops'` in the solid scene list (12780); `let colorStopsCapture` (13393); scene block (17507); capture object (17686); shared-loop skip (17732); `colorStopsReport` (18219); `...colorStopsReport,` (18266); `readScenario` guard tail (18370); error message list (18377); `registerProbeTip` untouched.
- `run.mjs`: usage comment (391), usage string (423), `scenarioRaw` guard (497), invalid-scenario message (499), default 512 sheet (661–662).
- `scriptTimelineCodec.test.ts` / `.photo.test.ts` / `studioScriptSnapshotCodec.test.ts` / `studioScriptSnapshotController.test.ts`: version pins 13 → 14 and every encoded byte-length pin +1 per stroke (the presence 0 byte).
- `paintPreferences.autoColor.test.ts`, `aquarelleAutoColor.test.ts`, `PhysicsPaintAutoColorButton.test.ts`, `PhysicsPaintPalette.test.ts`, `PhysicsPaintRightPanel.test.ts`, `aquarelleColorPicker.test.ts`: prefs fixtures gain `resamplePx: 0`; Studio wiring count pins (4 literals 1 → 2) + frozen-sampler pin.
- `relief.test.ts`: `scriptBegin` signature pin carries the 12th `pigmentStep = false` parameter (Deviation 3).
- `physicsPaintRotoScriptSchema.test.ts`: non-safe-integer fixture `Number.MAX_SAFE_INTEGER + 1` (Deviation 2).

## Requirement map

| Requirement | Delivered in | Evidence |
| --- | --- | --- |
| ikj-01 autoColorResamplePx preference + aquarelleAutoColor signal/setter/hydration/persistence + Re-sample menu row + tests | Task 2 | `paintPreferences.autoColor.test.ts`; `aquarelleAutoColor.test.ts`; `PhysicsPaintAutoColorButton.test.ts`; palette/right-panel/color-picker fixture pins |
| ikj-02 move capture seam + autoColorResampleDue trigger + guards + view props + Studio test pins | Task 2 | `aquarelleAutoColor.test.ts` due truth table; `PhysicsPaintStudio.test.ts` move-handler pins; `aquarelleColorPicker.test.ts` count pins |
| ikj-03 press-frozen pick source ref + stroke-end clear | Task 2 | `PhysicsPaintStudio.test.ts` press-slice freeze lines + stroke-end handler; view `onPointerUpCapture` / `onPointerCancelCapture` |
| ikj-04 synchronous live switch per re-sample | Task 2 | `PhysicsPaintStudio.test.ts` move-handler literals (`handleActiveColorChanged` + `setForeground` + `pushAquarelleLivePigment` + `pushAquarelleColorStop`); probe `liveVsReplay` row |
| ikj-05 colorStops record (layer + stop index), payload type + toStudioStroke, codec validation + clone, Roto schema both sites, AQTL v14, carriers + tests | Task 1 (payload/codec), Task 2 (layer/record-state/carriers/AQTL/Roto) | `colorStops.test.ts`; `scriptTimelineCodec.colorStops.test.ts`; `physicsPaintRotoScriptSchema.test.ts`; `aquarelleRecordState.colorStopsRecord.test.ts`; probe `replayDigest` row |
| ikj-06 resolveStrokeColorFeed + Engine pigStep hold-step + pendingSampleCount + adapter feed + tests | Task 1 | `engineScriptPigment.test.ts`; `engineAdapter.test.ts`; probe `replayDigest` + `liveVsReplay` rows |
| ikj-07 probe color-stops scenario + baselines/color-stops.json + harness pins + neutral identity | Task 3 | `harness.test.ts` color-stops describe; `compare.mjs` color-stops / blender / neutral-identity / watercolor-50; baselines-only check |
| ikj-08 skill docs + full gate set + SUMMARY with the 8 SPEC UAT rows PENDING | Task 3 | gate table below; this file |

## Measured probe evidence (baseline) beside the chosen thresholds

Baseline echo: `gate: color-stops`, `scenario: color-stops`, `brush: bristle-round`, `width/height 512`, `pass: true`, `verdict: MEDIUM-ENGINE CAPTURED`, 3 rows in order `segmentColour, replayDigest, liveVsReplay`; digests paper `8ec8ede5`, transparent `3069831d`, white `4deccc1e`, pigment `8bc551f0`, relief `6abc9dc5`; `byteLength` 1048576; `opaqueExportMinAlpha` 255 (surface paper); `visibleAlphaSamples` 6170, worst `x=145,y=239`, `visibleAlphaMaxDelta` 0; `bakeMs` 1504, `renderMs` 35; renderer `WebKit WebGL`.

### Rows

- **segmentColour** — left rect `{x0:169, y0:236, x1:225, y1:276}`: colour sum 5581.258461, relief 0, cover 926.948518, wet 0.332526; red 1810.53, blue 9.58, redShare 0.9947, blueShare 0.0053. Right rect `{x0:287, y0:236, x1:343, y1:276}`: colour sum 11046.850098, relief 0, cover 408.339117, wet 0.332306; red 374.67, blue 427.22, redShare 0.4672, blueShare 0.5328. Far rect `{x0:10, y0:20, x1:72, y1:82}`: colour/relief/cover/wet/red/blue all 0. `pass: true`.
- **replayDigest** — digestA `32675d53`, digestB `32675d53`, digestNoStops `4fd40422`; `replaysEqual: true`, `noStopsDiffers: true`; `pass: true`.
- **liveVsReplay** — replayDigest `32675d53`, liveDigest `32675d53`, `digestsEqual: true`; replayRight == liveRight (right rect as above, blueShare 0.5328 > redShare 0.4672); `pass: true`.

### Thresholds: chosen value, measured value, margin

| Threshold | Chosen | Measured | Margin |
| --- | --- | --- | --- |
| fieldZeroMax | 0.000001 | 0 (far rect all sums/red/blue) | — |
| leftRedShareMin | 0.5 | 0.9947 | 1.99x |
| rightBlueShareMin | 0.26 | 0.5328 | 2.05x |
| leftColourMin | 2700 | 5581.258461 | 2.07x |
| rightColourMin | 5500 | 11046.850098 | 2.01x |

No threshold was loosened to pass a row: each new floor sits at ~half the measured evidence (the 261227-ctf precedent).

## Gate results (Task 3 automated chain)

| Gate | Command | Result |
| --- | --- | --- |
| 1a package build | `pnpm --dir packages/efx-watercolor run build` | exit 0 (tsup ESM + DTS) |
| 1b package check | `pnpm --dir packages/efx-watercolor run check` | exit 0 (`tsc --noEmit`) |
| 1c package suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 77 test files passed (77); 1925 passed | 8 skipped (1933); harness.test.ts 259 tests |
| 2a app types | `pnpm --dir app exec tsc --noEmit` | exit 0 |
| 2b app suite | full app vitest JSON + node allow-list | 11464 tests (11358 passed, 9 failed, 96 todo, 1 pending) — ONLY the two allow-listed pre-existing files: `src/lib/projectIoFailureDialog.test.ts` (1 failed) and `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` (8 failed); node allow-list exit 0 |
| 3a color-stops probe | `run.mjs --gate color-stops --scenario color-stops` + `compare.mjs color-stops` | PASS — all 12 fields equal (color-stops vs baseline), exit 0; digests paper `8ec8ede5`, transparent `3069831d`, white `4deccc1e`, pigment `8bc551f0`; visibleAlphaSamples 6170; worst x=145,y=239; rows segmentColour / replayDigest / liveVsReplay all pass; capture bake 1119 ms render 31 ms (baseline 1504 / 35) |
| 3b blender | `run.mjs --gate blender --scenario blender` + `compare.mjs blender` | PASS 12/12 (digests paper `1a37a3b7`, transparent `29531877`, white `1ed9fa19`, pigment `86c49bbb` unchanged) |
| 3c neutral-identity | `run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS 12/12 (paper `d2bd637a`, transparent `291d4a11`, white `6ba88334`, pigment `13b8af1d`) |
| 3d watercolor-50 | `run.mjs --gate watercolor-50 --scenario watercolor-50 --size 1080` + `compare.mjs watercolor-50` | PASS 12/12 (paper `2b4a86d7`, transparent `7f56e401`, white `bc74be59`, pigment `432f3a3f`) |
| 3e baselines scope | `git status --porcelain -- packages/efx-watercolor/probe/medium-engine/baselines` | only `color-stops.json` added |
| 4 skill doc greps | `grep -q autoColorResamplePx` SKILL.md; `grep -q colorStops` SKILL.md + references/auto-color.md | present (SKILL.md 122 lines, references/auto-color.md 178 lines) |
| 5 SUMMARY | this file | exists, non-empty, contains PENDING and "the colour changes by segments along the stroke" |

## Decisions Made

- `colorStops` is an optional per-stroke payload field present only when re-sampled; the base `color` stays the press-sampled colour and stops override from their index on; absent stays absent; Re-sample 0 = the press-only law byte-identical.
- Stop index = `Math.max(0, (samples?.length ?? 0) - engine.pendingSampleCount())` — the engine queue is a suffix of `__samples`, so the drained count is the index of the first sample that will paint in the new pigment; the capture-phase move seam runs before the engine's pointermove so the queued sample's index is exact; a same-index re-sample replaces the stop (pop then push); a same colour (case-insensitive) is skipped; the press base colour is captured through the live pigment sink before painting.
- The pick source is built ONCE at press and frozen in `autoColorFrozenRef` when `resamplePx > 0` (one `exportCanvas` per stroke, never per move); DOM layers composite live; both refs are cleared at pointerup / pointercancel and at stroke end.
- The anchor re-sets BEFORE sampling: a null sample keeps the current colour (never black) and still re-anchors; the move seam never preventDefaults, stops propagation, captures the pointer or writes colour state on a null sample.
- `pigStep` hold-step law in `advanceSample` (`if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; } else { ... }`) — replay matches the live hard swap (probe `liveVsReplay` row digest-equal).
- `resolveStrokeColorFeed`: colorStops without anchors resolves a per-sample `Pigment[]` (sample `i` takes the latest stop with `stop.i <= i`, else base) with `step: true`; anchors or no stops keep `resolveStrokeColors` with `step: false`; a null base fails closed (`{ colors: null, step: false }`).
- AQTL v14: one presence byte per stroke after `solidPressureSize` and before `pointCount` (presence 0 costs one byte and invents no key); decoder reads v3..v14; a v13 body decodes with no `colorStops` and upgrades on re-encode; encoder refuses malformed stop lists before writing; decoder refuses a presence not 0/1, a zero count, a table past the body (`invalid-count`) and non-ascending `i` (`invalid-value`).
- Probe thresholds sit at ~half the measured evidence (never loosened); the baseline is recorded from `run.mjs` only; only `baselines/color-stops.json` is added; every other baseline stays byte-identical.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Unused `StudioPoint` type import removed from `scriptTimelineCodec.colorStops.test.ts`**
- **Found during:** Task 2 (`pnpm --dir app exec tsc --noEmit` TS6196 unused local)
- **Issue:** The new test file imported `StudioPoint` without a reference; `tsc --noEmit` fails on unused imports in this project.
- **Fix:** Removed the unused import from the import block (the test casts strokes through `StudioStroke<AquarelleStrokePayload>` instead).
- **Files modified:** app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts
- **Committed in:** `e97a65beb` (Task 2 commit)

**2. [Rule 1 - Bug] Roto schema non-safe-integer fixture uses `Number.MAX_SAFE_INTEGER + 1`**
- **Found during:** Task 2 (the new Roto schema refusal cases)
- **Issue:** The plan's example fixture `{ i: 0x100000000 }` is a safe integer (2^32 < 2^53), so the Roto boundary (safe integer `i >= 0`) correctly accepts it; only the AQTL binary encoder enforces the u32 range.
- **Fix:** The Roto non-safe-integer refusal fixture uses `Number.MAX_SAFE_INTEGER + 1`; the AQTL test keeps its own `i: 0x100000000` refusal case at the binary encoder boundary.
- **Files modified:** app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts
- **Committed in:** `e97a65beb` (Task 2 commit)

**3. [Rule 1 - Bug] `relief.test.ts` scriptBegin signature pin moved**
- **Found during:** Task 1 (package suite after the Engine trailing parameter was added)
- **Issue:** `relief.test.ts` pinned the old `scriptBegin(... smoothRelief = false): boolean {` signature literal; adding the 12th `pigmentStep = false` parameter broke that stale pin (the file was not in the plan's files list).
- **Fix:** Updated the signature pin to `... smoothRelief = false, pigmentStep = false): boolean {` with a one-line comment (smoothRelief stays the 11th argument); no production code touched.
- **Files modified:** packages/efx-watercolor/src/playground/relief.test.ts
- **Committed in:** `c5dcd52bf` (Task 1 commit)

---

**Total deviations:** 3 auto-fixed Rule 1 items (one stale signature pin, one unused import, one test fixture).
**Impact on plan:** No production law changed beyond the plan; all fixes are test-side only.

## Issues Encountered

- The `probe.ts` / `run.mjs` closed lists (solid-scene condition, `readScenario` guard, message, usage string, scenario guard, default size) had to accept the new `color-stops` scenario; the harness pins moved at seven sites and the new color-stops describe pins every registration literal and the baseline shape.
- `compare.mjs` needed no edit (generic gate path reads the scenario's own `pass` field).
- Live UAT is pending (all 8 SPEC acceptance rows).

## Pre-existing issues (not fixed)

- App vitest: `src/components/physic-paint/view/PhysicsPaintReferenceGhost.test.ts` and `src/lib/projectIoFailureDialog.test.ts` — pre-existing failures, allow-listed in the gate check, not touched.

## Known Stubs

None — no stub, placeholder or TODO introduced; the probe rows carry real measured evidence and the skill entries describe the shipped law.

## Live UAT — SPEC acceptance rows (all APPROVED, artist live UAT 2026-12-27)

Automated verification is not live UAT. Every SPEC acceptance row below is **APPROVED** — confirmed by the artist in the live app on 2026-12-27 (after UAT rounds 1 and 2 below).

| # | Scenario | Expected | Status |
|---|---|---|---|
| 1 | Auto-color ON, Re-sample ~60 px; sweep the pen across two colour areas (e.g. red left, blue right) | the stroke starts in the colour under the press and turns to the colour it passes over — the colour changes by segments along the stroke | APPROVED |
| 2 | Re-sample 0 (default) | the stroke is one colour sampled at press — today's behaviour untouched | APPROVED |
| 3 | Sweep over blank / transparent paper | keeps the current colour — never black | APPROVED |
| 4 | Sweep over a painted texture / mixed colours | the colour follows the grid average under the pointer as the pen travels | APPROVED |
| 5 | Photo source (Canvas vs Photo) | the re-sample follows the selected source (photo wins where the photo has a pixel; the canvas law elsewhere) | APPROVED |
| 6 | Undo / redo, leave-reopen, forced re-render, Play Script bake | the stroke replays the exact colour segments — live = committed | APPROVED |
| 7 | Another stroke / another tool afterwards | the non-continuous stroke records no stops; every existing law byte-identical | APPROVED |
| 8 | Auto-color menu | the Re-sample row shows and persists; turning Auto-color OFF stops all sampling | APPROVED |

- Live UAT status: **APPROVED** (8/8 rows) — artist live UAT 2026-12-27.
- Pre-UAT automated state: automated-ready (all deterministic gates green, probe baseline recorded, identity baselines byte-identical).

## Live UAT — artist APPROVED (2026-12-27)

_All 8 rows above: artist APPROVED live in the Studio on 2026-12-27._

- Shipped law accepted as-is: continuous re-sample at the shipped Re-sample band, the colour follows the pointer continuously (coalesced seam + colour merge + per-sample live pigment), the painted-placement pick law — no retune.

### UAT rounds folded into the approval (same quick, after the initial delivery)

- **Round 1 (`cf8fcac92`) — bristle carrier step law + deferred palette write.** `uPigmentStep` on the carrier shader: carrierPass compares `this.pigment.coeffs` by VALUE against `bristleCarrierCoeffs` (seeded by beginBristles) and recharges the carried paint outright on a change — the refill rate is the tank law and Medium's Refill 0 never refills. Studio defers the palette/state write (`autoColorPendingColorRef`) to stroke end — one Studio re-render per stroke, not one per re-sample; the layer gates the per-frame palette re-apply while a stroke is in flight (`if (!painting)`). color-stops probe re-baselined with refill 0; every other baseline byte-identical.
- **Round 2 (`dfeb3f3a5`, `9f43eec57`) — continuous at 1 px, colour merge, painted-placement pick.**
  - Per-sample live pigment: `EngineCallbacks.onSamplePigment(event)` — pushSample plants `pig` on the queued live sample; `advanceSample` is the ONE ramp law (`pigFrom = pigTo; pigTo = q.pig`) for live and scripted samples alike; the `pigStep` hold-step and the 12th/9th script args are retired; adapter `resolveStrokeColorFeed` returns the per-sample `Pigment[]` only.
  - Coalesced move seam: the seam reads `getCoalescedEvents()` (the engine's idiom) — per coalesced sample a distance-gated re-sample at its own position, stop index = drained sample count + the sample's index in the batch (`pushAquarelleColorStop(hex, offset)`).
  - Colour merge: the sampled hex becomes a blend target; every pointer sample lerps `lerpAutoColorHex(from, to, travelled / resamplePx)` across the gap until the next re-sample; one colour per sample through `setAquarelleLiveSampleColor` (WeakMap door) → the layer's `onSamplePigment` → the queued sample's `pig` → the engine ramp; a stop per colour change (ascending i); palette write still deferred to stroke end.
  - Painted-placement pick law (67-UAT-2 amended on the pick path only): `createPlacementPickSampler` / `placementFromPhotoEvent` — where the sheet has no pigment over a painted placement the placement's graded source pixel answers (placementSampler for the 1×1 picker and the Auto-color canvas source; the colour-reference placement sampler for the Auto-color Photo source); paint on top still wins.
  - color-stops probe re-baselined (replay digest `ac4f7a47`, liveVsReplay digest-equal; thresholds 0.49 / 0.5 / 2800 / 9300); blender / neutral-identity / watercolor-50 / photo-blend baselines byte-identical. Skill docs updated (`d96b38636`).

## Next Phase Readiness

- Auto-color continuous ships: the opt-in `autoColorResamplePx` pref (0 = the press-only law byte-identical), the Re-sample row, the coalesced move seam with the press-frozen pick source, the colour merge lerp and the per-sample live pigment ramp (live = committed), `colorStops` validated at payload codec / Roto schema / AQTL v14, the color-stops probe; the painted-placement pick law.
- Automated proof: package build/check/suite, app tsc + suite (pre-existing failures only), probe color-stops / blender / neutral-identity / watercolor-50 compares, baselines-only-color-stops check, skill greps, SUMMARY greps.
- Open: the two pre-existing app test files.

---
*Phase: 261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au*
*Completed: 2026-12-27 — artist UAT APPROVED 2026-12-27 (8/8 rows)*

## Self-Check: PASSED

- All 41 files exist on disk (40 touched across the 3 task commits + this SUMMARY.md).
- Commits verified as ancestors of HEAD: `c5dcd52bf` (Task 1), `e97a65beb` (Task 2), `497a4b23b` (Task 3).
- Ledger measured: `plan_head_before` `0b893486984c3255ea9972cc3872d58495c0030c`, `plan_head_after` `497a4b23b6c0de60047c6e94fed450ad0c96f732`, commits 3 (`git rev-list --count`); actuals tokens 55677 (222707 diff chars / 4).
- Coverage block: `gsd_run query uat.classify-coverage --summary ...` exit 0, valid JSON, `missing_block: false`, `errors: []`, 8 deliverables present (D1-D8).
- SUMMARY exists, non-empty, contains PENDING (8 SPEC live-UAT rows) and "the colour changes by segments along the stroke".
- Full Task 3 automated chain green: package build + check + vitest (77 files, 1925 passed | 8 skipped), app tsc (exit 0), app vitest (11464 tests, 11358 passed, 9 failed — only the two allow-listed pre-existing files), color-stops / blender / neutral-identity / watercolor-50 compares PASS 12/12, baselines-only-color-stops check, skill greps, SUMMARY greps.

