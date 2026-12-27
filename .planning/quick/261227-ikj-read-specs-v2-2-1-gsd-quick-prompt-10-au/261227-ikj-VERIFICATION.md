---
phase: 261227-ikj
verified: 2026-12-27T14:02:45Z
status: human_needed
score: 8/8 must-haves verified
covered_files: [
  ".claude/skills/efx-paint-auto-color/SKILL.md",
  ".claude/skills/efx-paint-auto-color/references/auto-color.md",
  ".planning/quick/261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au/261227-ikj-PLAN.md",
  ".planning/quick/261227-ikj-read-specs-v2-2-1-gsd-quick-prompt-10-au/261227-ikj-SUMMARY.md",
  "app/src/components/physic-paint/PhysicsPaintStudio.test.ts",
  "app/src/components/physic-paint/PhysicsPaintStudio.tsx",
  "app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.colorStops.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.photo.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.test.ts",
  "app/src/components/physic-paint/performance/scriptTimelineCodec.ts",
  "app/src/components/physic-paint/performance/studioScriptSnapshotCodec.test.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoDuplicateScript.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.test.ts",
  "app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts",
  "app/src/components/physic-paint/snapshot/studioScriptSnapshotController.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx",
  "app/src/components/physic-paint/view/PhysicsPaintPalette.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintRightPanel.test.ts",
  "app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx",
  "app/src/components/physic-paint/view/aquarelleAutoColor.test.ts",
  "app/src/components/physic-paint/view/aquarelleAutoColor.ts",
  "app/src/components/physic-paint/view/aquarelleColorPicker.test.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.colorStopsRecord.test.ts",
  "app/src/components/physic-paint/view/aquarelleRecordState.ts",
  "app/src/components/physic-paint/view/aquarelleStrokeSelection.ts",
  "app/src/lib/paintPreferences.autoColor.test.ts",
  "app/src/lib/paintPreferences.ts",
  "packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json",
  "packages/efx-watercolor/probe/medium-engine/harness.test.ts",
  "packages/efx-watercolor/probe/medium-engine/probe.ts",
  "packages/efx-watercolor/probe/medium-engine/run.mjs",
  "packages/efx-watercolor/src/adapter/engineAdapter.test.ts",
  "packages/efx-watercolor/src/adapter/engineAdapter.ts",
  "packages/efx-watercolor/src/payload/codec.ts",
  "packages/efx-watercolor/src/payload/colorStops.test.ts",
  "packages/efx-watercolor/src/payload/toStudioStroke.ts",
  "packages/efx-watercolor/src/playground/Engine.ts",
  "packages/efx-watercolor/src/playground/engineScriptPigment.test.ts",
  "packages/efx-watercolor/src/playground/relief.test.ts"
]
covered_digest: "v5:sha256:572bc8bd237c1af48c0290bcdfb01a8d95313dda629cd9fedaa1b5134446e5e1"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Auto-color ON, Re-sample ~60 px; sweep the pen across two colour areas (e.g. red left, blue right)"
    expected: "the stroke starts in the colour under the press and turns to the colour it passes over — the colour changes by segments along the stroke"
    why_human: "Live pen gesture over the canvas — segment feel and colour-switch timing are artist UAT (SPEC acceptance row 1)"
  - test: "Re-sample 0 (default)"
    expected: "the stroke is one colour sampled at press — today's behaviour untouched"
    why_human: "Live regression check of the default press-only feel (SPEC acceptance row 2)"
  - test: "Sweep over blank / transparent paper"
    expected: "keeps the current colour — never black"
    why_human: "Live canvas content under the pointer (SPEC acceptance row 3)"
  - test: "Sweep over a painted texture / mixed colours"
    expected: "the colour follows the grid average under the pointer as the pen travels"
    why_human: "Live visual colour-follow on real painted content (SPEC acceptance row 4)"
  - test: "Photo source (Canvas vs Photo)"
    expected: "the re-sample follows the selected source (photo wins where the photo has a pixel; the canvas law elsewhere)"
    why_human: "Live Photo-reference modal source switch with a real photo (SPEC acceptance row 5)"
  - test: "Undo / redo, leave-reopen, forced re-render, Play Script bake"
    expected: "the stroke replays the exact colour segments — live = committed"
    why_human: "End-to-end live-vs-committed visual replay in the app (probe digests already prove the engine-level parity) (SPEC acceptance row 6)"
  - test: "Another stroke / another tool afterwards"
    expected: "the non-continuous stroke records no stops; every existing law byte-identical"
    why_human: "Live multi-stroke regression session (SPEC acceptance row 7)"
  - test: "Auto-color menu"
    expected: "the Re-sample row shows and persists; turning Auto-color OFF stops all sampling"
    why_human: "Live menu interaction and persistence across reload (SPEC acceptance row 8)"
---

# Quick Task 261227-ikj: Auto-color continuous re-sampling — Verification Report

**Task Goal:** Read SPECS/v2.2.1/GSD-QUICK-PROMPT-10-auto-color-continuous.md and implement it exactly — while a stroke is in flight with Auto-color ON, re-sample the canvas colour every N CSS px of pointer travel and switch the brush colour for the rest of the stroke (segments), recording the colour changes so replay/bake paints the same segments.
**Verified:** 2026-12-27T14:02:45Z
**Status:** human_needed
**Re-verification:** No — initial verification

Commits verified: `c5dcd52bf` (Task 1, package payload/codec/Engine/adapter), `e97a65beb` (Task 2, app preference/menu/seam/record/codec-Roto-AQTL/carriers), `497a4b23b` (Task 3, probe/baseline/harness/skill docs/SUMMARY). Plan revision `0b8934869` baseline for diff scope; `git diff --stat 0b8934869..HEAD -- packages/efx-watercolor/probe/medium-engine/baselines/` shows only `baselines/color-stops.json` added (+143) — every existing baseline unchanged.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
| --- | ----- | ------ | -------- |
| 1 | Preference + menu: `autoColorResamplePx` (0 default, 0..200) persists via load/save (key `autoColorResamplePx`, `normalizeAutoColorResamplePx`); signal + compare-then-write setter in `aquarelleAutoColor.ts` joined to hydrate/persist; Auto-color dropdown gains a `Re-sample` SliderStepper row (0..200, step 1, disabled with menu, persists on commit, never closes menu); 0 = press-only law | ✓ VERIFIED | `app/src/lib/paintPreferences.ts`: `AUTO_COLOR_RESAMPLE_PX_DEFAULT = 0`, `AUTO_COLOR_RESAMPLE_PX_MAX = 200`, `AUTO_COLOR_RESAMPLE_PX_KEY = 'autoColorResamplePx'`, `normalizeAutoColorResamplePx` (non-finite → 0, `Math.min(200, Math.max(0, Math.round(value)))`), `resamplePx` in load/save. `app/src/components/physic-paint/view/aquarelleAutoColor.ts`: `aquarelleAutoColorResamplePx = signal(DEFAULT)`, compare-then-write `setAquarelleAutoColorResamplePx`, hydrate/persist join. `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx`: SliderStepper `label="Re-sample"` min 0 max 200 step 1 precision 0 `ariaLabel="Auto-color re-sample distance"` `disabled={disabled}` `onChange={(v) => setAquarelleAutoColorResamplePx(v)}` `onCommit={() => persistAquarelleAutoColor()}` inside `menuRef` div (outside-pointerdown capture ignores contains(target)); toggle / 2-4-16 / Canvas-Photo rows unchanged. Tests pass: `paintPreferences.autoColor.test.ts`, `aquarelleAutoColor.test.ts`, `PhysicsPaintAutoColorButton.test.ts` (Re-sample row tests lines 360-416: label/value/bounds/step/disabled, onChange leaves menu open and does not persist, onCommit persists `{ enabled: true, gridPx: 4, source: 'photo', resamplePx: 60 }`). |
| 2 | Trigger: with Auto-color ON and resamplePx > 0, stack's `onPointerMoveCapture` calls `handleAquarelleAutoColorMoveSample`; `autoColorResampleDue` pure helper gates on travel ≥ N CSS px; re-samples `sampleAquarelleStackColorGrid` with same gridPx + effective source (Photo→Canvas fallback) and re-anchors; null sample keeps colour and anchors; OFF/0 first-statement no-op; handler never consumes event, never deactivates Auto-color | ✓ VERIFIED | `app/src/components/physic-paint/view/PhysicsPaintStudioView.tsx`: stack div has `onPointerMoveCapture={(event) => { props.onAutoColorMoveSample?.(event, event.currentTarget as HTMLElement); }}` plus `onPointerUpCapture`/`onPointerCancelCapture` calling `onAutoColorStrokeEnd`, siblings of the press seam. `PhysicsPaintStudio.tsx` `handleAquarelleAutoColorMoveSample` (lines 3016-3052): first statements `if (aquarelleAutoColorEnabled.peek() !== true) return; const resamplePx = aquarelleAutoColorResamplePx.peek(); if (resamplePx <= 0) return;` then frozen/anchor null guard, `(event.buttons & 1) !== 1`, select mode, isPlaying, lift/pen eraser, vector pen/path edit guards; `autoColorResampleDue(anchor, {x,y}, resamplePx)` from `aquarelleAutoColor.ts` (`resamplePx > 0 && anchor !== null && Math.hypot(point.x - anchor.x, point.y - anchor.y) >= resamplePx`); re-anchor BEFORE sampling; `sampleAquarelleStackColorGrid` with frozen paint/beneath/photo cells + live stack + same gridPx + photo→canvas fallback; non-null hex applies, null keeps colour; no preventDefault/stopPropagation/setPointerCapture; no `handleManualColorChanged` (which would deactivate). Pins in `PhysicsPaintStudio.test.ts`; `aquarelleAutoColor.test.ts` covers `autoColorResampleDue`. |
| 3 | Frozen base: press handler freezes press-built `buildAquarellePickSource()` (paintCanvas snapshot BEFORE stroke, beneathCanvas, photoSourceSampler) + press anchor in refs when resamplePx > 0 (null when 0); re-samples read that frozen paintCanvas (never fresh exportCanvas per re-sample); DOM stack + photo sampler stay live; `onAutoColorStrokeEnd` clears both refs; zero-point gesture leaves no stale refs | ✓ VERIFIED | `PhysicsPaintStudio.tsx` lines 2942-2943 refs `autoColorFrozenRef` / `autoColorAnchorRef`; `handleAquarelleAutoColorSample` (2974-3010) freezes `pick` and anchor only when `resamplePx > 0` (else null); move handler calls `sampleAquarelleStackColorGrid(stack, pick.paintCanvas, pick.beneathCanvas, pick.photoSourceSampler, ...)` — no `exportCanvas` in the move handler; `handleAquarelleAutoColorStrokeEnd` sets both refs to null; wired to `onAutoColorStrokeEnd` via pointerup/pointercancel capture. Pinned in `PhysicsPaintStudio.test.ts`. |
| 4 | Live switch: each non-null re-sample calls `handleActiveColorChanged(hex)` + `paintStore.setForeground(hex)` + `pushAquarelleLivePigment(hex)` + `pushAquarelleColorStop(hex)` synchronously in the move capture before the engine's pointermove queues the sample; last sampled colour stays on brush after release; step change (no gradient) | ✓ VERIFIED | `PhysicsPaintStudio.tsx` move handler: on non-null hex → `handleActiveColorChanged(hex); paintStore.setForeground(hex); pushAquarelleLivePigment(hex); pushAquarelleColorStop(hex);` all synchronous in the capture phase (before the engine's bubble-phase pointermove). `handleActiveColorChanged` is a settings colour setter — does NOT deactivate auto-color (`handleManualColorChanged` is the deactivating path). Step semantics proven by `pigStep` hold (truth 6) and probe `liveVsReplay.digestsEqual = true`. |
| 5 | Recorded stops: `AquarelleCanvasLayer` records `colorStops [{ i, color }]` only when ≥1 effective stop landed — `i = Math.max(0, (__samples?.length ?? 0) - engine.pendingSampleCount())`; base colour captured via live-pigment sink before first sample; no-op stops skipped, same-i re-sample replaces; zero stops = no `colorStops` key. Payload carries colorStops on `AquarelleStroke` + `AquarelleStrokePayload` via `toStudioStroke` conditional copy; codec fail-closed (non-empty, safe int i ≥ 0, `/^#[0-9a-fA-F]{6}$/`, strictly ascending i) + clone; Roto schema same rule both boundaries (refusal `engine.colorStops`); AQTL v14 marker (reads 3..14); duplicate/PlayScript-fallback/stroke-selection/getRecordedAquarellePayload/restoreAquarelleRecordTimeline carriers conditional fresh copy | ✓ VERIFIED | `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx`: `pendingPressColor`/`strokeBaseColor`/`strokeColorStops`; `registerAquarelleColorStopSink` sink computes `stopIndex = Math.max(0, (samples?.length ?? 0) - pending)`; same-colour early return; same-i pop-then-push; stroke literal `color: stops.length > 0 && baseColor !== null ? baseColor : colorRef.current` and `...(stops.length > 0 ? { colorStops: stops } : {})`; cleanup unregisters both sinks. `aquarelleRecordState.ts`: `registerAquarelleColorStopSink`/`pushAquarelleColorStop`, conditional fresh-copy in `restoreAquarelleRecordTimeline` + `getRecordedAquarellePayload`. `packages/efx-watercolor/src/payload/toStudioStroke.ts`: `AquarelleColorStop`, optional `colorStops` on both interfaces, conditional fresh map copy. `codec.ts`: `COLOR_STOP_HEX = /^#[0-9a-fA-F]{6}$/`, `isValidColorStops` (array, 1..0xffff, safe int i ≥ 0, strict hex, strictly ascending), checked in `isStrokeShape`, `cloneStrokeForWire`. `physicsPaintRotoScriptSchema.ts`: `isValidColorStops` rule, `describeEngineRefusal` → `'engine.colorStops'` (~634), `isEnginePayloadAquarelleStroke` false (~781), used at lines 541 / 719. `scriptTimelineCodec.ts`: `SCRIPT_TIMELINE_BINARY_VERSION = 14`, reads 3..14, encode fail-closed + u8 presence + u16 count + per-stop u32 i + u8 r,g,b; decode v14-only with presence/count 0 refusal/remaining-check/ascending check; conditional spread. Carriers: `physicsPaintRotoDuplicateScript.ts` (~240), `physicsPaintRotoPlayScriptController.ts` (~4663), `aquarelleStrokeSelection.ts` (~1247) conditional fresh copy. Tests pass: `colorStops.test.ts`, `scriptTimelineCodec.colorStops.test.ts`, `physicsPaintRotoScriptSchema.test.ts`, `aquarelleRecordState.colorStopsRecord.test.ts`. |
| 6 | Replay step: `resolveStrokeColorFeed` resolves per-sample `Pigment[]` from colorStops (latest stop `i <= sampleIndex`, else base; anchors keep `resolveStrokeColors` untouched) with `step=true`; adapter feeds `pigmentStep` into `scriptBegin`/`scriptMove`; `advanceSample` holds `s.pigFrom = s.pigTo = q.pig` for a step sample; `pigmentAt` returns `to` when `from === to`; non-colorStops never sets `pigStep` (261111-wd6 ramp byte-identical); live = committed across bake / Play Script / forced re-render | ✓ VERIFIED | `packages/efx-watercolor/src/adapter/engineAdapter.ts`: `StrokeColorFeed`, `resolveStrokeColorFeed(stroke, pts)` (no stops → `resolveStrokeColors` with step false; anchors same; null base → `{colors: null, step: false}`; else per-sample list with `step: true`); `colorStep` on active/feed states/cursor; 3 activation sites (lines 875, 903, 933); `feedDueSample` passes `pigmentStep` as trailing arg of `scriptBegin` (after smoothRelief) / `scriptMove` (after samplePigment). `packages/efx-watercolor/src/playground/Engine.ts`: `Sample.pigStep`, `scriptBegin(..., smoothRelief = false, pigmentStep = false)`, `scriptMove(..., pigment?, pigmentStep = false)`, `...(pigmentStep ? { pigStep: true } : {})`, `pendingSampleCount() { return this.queue.length; }`, advanceSample hold at line 4559 (`if (q.pigStep === true) { s.pigFrom = s.pigTo = q.pig ?? null; }`), `pigmentAt` returns `to` when equal. `applyStroke` (line 850) is the bake path (`aquarelleBake.ts:1519`). Tests pass: `engineAdapter.test.ts` resolveStrokeColorFeed describe (6 tests), `engineScriptPigment.test.ts`, `relief.test.ts` (updated scriptBegin signature pin). Probe `liveVsReplay`: liveDigest = replayDigest = `32675d53`, `digestsEqual: true`, `pass: true`; `replayDigest`: digestA = digestB = `32675d53`, noStops `4fd40422` differs. |
| 7 | Probe + neutral identity: color-stops scenario (512 sheet, bristle-round, 17-sample, base BLENDER_MIX_RED, stop `{ i: 8, color: BLENDER_MIX_BLUE }`), segment colour position + replay digest + live-vs-replay digest equality; `baselines/color-stops.json` recorded from run.mjs only; `compare.mjs color-stops` exits 0; blender / neutral-identity / watercolor-50 and every existing baseline stay byte-identical; harness pins updated; closed lists with `color-stops` appended LAST | ✓ VERIFIED (note below) | `probe.ts`: `ScriptEntry.colorStops`, `solidScene` includes `color-stops`, scene block after photo-blend with thresholds `{ fieldZeroMax: 1e-6, leftRedShareMin: 0.5, rightBlueShareMin: 0.26, leftColourMin: 2700, rightColourMin: 5500 }`, rows segmentColour / replayDigest / liveVsReplay, live arm uses queue.push cadence + `setPigment(pigmentFromHex(BLENDER_MIX_BLUE))` at i=8, replay arm `adapter.applyStroke(stopsEntry)`, digests via `digestCanvas(engine.exportCanvas('transparent', true, true)).digest`; `readScenario` chain: `"color-stops", ` inserted after `"photo-blend", `; registerProbeTip untouched. `run.mjs` usage/guards/default size 512 updated; `compare.mjs` unchanged (generic path) and `compare.mjs color-stops` PASS all 12 fields equal, exit 0. Baseline `baselines/color-stops.json` 143 lines, pass true, rows all pass. `git diff --stat 0b8934869..HEAD -- .../baselines/` — only color-stops.json added. `harness.test.ts` 7 moved pins + 5 new color-stops tests (5 passed when run). Regression probes: neutral-identity PASS 12/12; blender PASS 12/12; watercolor-50 --size 1080 PASS 12/12. **Note:** the truth text's parenthetical "(createAquarelleBake frameCount 1 encodeWebp)" is stale relative to the plan's own Section A §7 spec, which defines the live arm as a scripted live-swap (scriptBegin + queue.push cadence) versus `adapter.applyStroke` replay with `digestCanvas(engine.exportCanvas('transparent', true, true)).digest`. `createAquarelleBake` itself replays through `adapter.applyStroke` (`aquarelleBake.ts:1519`), so live-vs-bake parity holds in substance through the replay-digest equality plus the `applyStroke` path. Verified against the plan's detailed spec, not the stale parenthetical. |
| 8 | Docs, gates, SUMMARY: `.claude/skills/efx-paint-auto-color/SKILL.md` + `references/auto-color.md` document the continuous re-sample law (resamplePx, frozen sampling base, colorStops + per-sample pigment replay) and keywords; full gate set green; SUMMARY records measured thresholds with margins and the 8 SPEC acceptance rows verbatim as PENDING | ✓ VERIFIED | Skill docs changed (+52 SKILL.md, +90 references/auto-color.md) containing `autoColorResamplePx`, `autoColorResampleDue`, `colorStops`, `pushAquarelleColorStop`, `registerAquarelleColorStopSink`, `pendingSampleCount`, `resolveStrokeColorFeed`, `pigStep`. Gates re-run by verifier: package `vitest run` 77 files / 1925 passed | 8 skipped; app `tsc --noEmit` exit 0; app `vitest run` 526 passed | 2 failed — failures ONLY in the allow-listed pre-existing files `PhysicsPaintReferenceGhost.test.ts` (8) and `projectIoFailureDialog.test.ts` (1), matching SUMMARY (11358 passed | 9 failed | 1 skipped | 96 todo); targeted suites all pass (see Behavioral Spot-Checks). SUMMARY.md (untracked on disk — orchestrator commits) records thresholds/margins table and the 8 SPEC rows verbatim as PENDING. |

**Score:** 8/8 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| `packages/efx-watercolor/src/payload/toStudioStroke.ts` | `AquarelleColorStop` + optional `colorStops` on payload/stroke + conditional fresh copy | ✓ VERIFIED | Interface + both types + `toStudioStroke` conditional fresh map copy |
| `packages/efx-watercolor/src/payload/codec.ts` | fail-closed validation + clone | ✓ VERIFIED | `COLOR_STOP_HEX`, `isValidColorStops`, wired into `isStrokeShape` + `cloneStrokeForWire` |
| `packages/efx-watercolor/src/playground/Engine.ts` | hold-step `pigStep` + `pendingSampleCount` | ✓ VERIFIED | `Sample.pigStep`, scriptBegin/scriptMove trailing arg, advanceSample hold line 4559, `pendingSampleCount()` returns `this.queue.length` |
| `packages/efx-watercolor/src/adapter/engineAdapter.ts` | `resolveStrokeColorFeed` + `colorStep` → `pigmentStep` | ✓ VERIFIED | Feed helper, `colorStep` on active/feed states, 3 call sites, `feedDueSample` trailing arg |
| `packages/efx-watercolor/probe/medium-engine/baselines/color-stops.json` | recorded baseline | ✓ VERIFIED | 143 lines, gate/scenario `color-stops`, pass true, rows all pass; only baseline changed |
| `app/src/lib/paintPreferences.ts` | persisted `autoColorResamplePx` | ✓ VERIFIED | default 0 / max 200 / key / normalize / load-save wiring |
| `app/src/components/physic-paint/view/aquarelleAutoColor.ts` | signal + setter + due helper | ✓ VERIFIED | signal, compare-then-write setter, `autoColorResampleDue`, hydrate/persist join |
| `app/src/components/physic-paint/view/PhysicsPaintAutoColorButton.tsx` | Re-sample row | ✓ VERIFIED | SliderStepper row inside menu, disabled passthrough, onChange/onCommit wiring |
| `app/src/components/physic-paint/view/aquarelleRecordState.ts` | color-stop sink twin + conditional fresh copies | ✓ VERIFIED | `registerAquarelleColorStopSink`/`pushAquarelleColorStop`, restore + payload conditional copies |
| `app/src/components/physic-paint/engine/AquarelleCanvasLayer.tsx` | stop recording on stroke literal | ✓ VERIFIED | sink index math, base capture, skip/replace rules, conditional `colorStops` spread, sink cleanup |
| `app/src/components/physic-paint/PhysicsPaintStudio.tsx` | move seam handler + frozen refs + live switch + clear on end | ✓ VERIFIED | refs 2942-2943, press 2974-3010, move 3016-3052, end clears both, resolve args wired |
| `app/src/components/physic-paint/performance/scriptTimelineCodec.ts` | AQTL v14 marker | ✓ VERIFIED | `SCRIPT_TIMELINE_BINARY_VERSION = 14`, reads 3..14, encode/decode with fail-closed checks |
| `app/src/components/physic-paint/roto/physicsPaintRotoScriptSchema.ts` | same rule both boundaries | ✓ VERIFIED | `isValidColorStops` rule, `engine.colorStops` refusal, both boundary functions use it |
| `.planning/quick/261227-ikj-.../261227-ikj-SUMMARY.md` | SUMMARY with thresholds + 8 PENDING rows | ✓ VERIFIED | exists on disk, substantive (52.5 KB), thresholds/margins + 8 SPEC rows PENDING; untracked in git — orchestrator commits |

### Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| `PhysicsPaintStudio.tsx` | `PhysicsPaintStudioView.tsx` | `onAutoColorMoveSample` ← `onPointerMoveCapture`; `onAutoColorStrokeEnd` ← `onPointerUpCapture`/`onPointerCancelCapture`; siblings of press seam | WIRED | Props declared and passed in `canvasStackPropsMemo`; stack div attaches all three capture handlers; move handler reads frozen pick-source ref |
| `PhysicsPaintStudio.tsx` | `AquarelleCanvasLayer.tsx` | `pushAquarelleLivePigment` + `pushAquarelleColorStop` → `registerAquarelleLivePigmentSink` / `registerAquarelleColorStopSink`; stop index `max(0, __samples.length - engine.pendingSampleCount())` | WIRED | Both sink registrars; stop sink computes index exactly as specified; cleanup unregisters both |
| `engineAdapter.ts` | `Engine.ts` | `resolveStrokeColorFeed` → `feedDueSample` trailing `pigmentStep` arg of `scriptBegin`/`scriptMove` → advanceSample `pigFrom = pigTo = q.pig` → `pigmentAt` returns `to` when equal | WIRED | All three call sites (875, 903, 933); Engine hold at line 4559; `pigmentAt` equality path; probe digest equality proves end-to-end |
| `toStudioStroke.ts` | `scriptTimelineCodec.ts` | `AquarelleColorStop` + conditional copy → codec `isStrokeShape` / `cloneStrokeForWire` → AQTL v14 marker + Roto schema both boundaries | WIRED | codec, AQTL v14, Roto schema all validate the same shape fail-closed |
| `aquarelleRecordState.ts` | `toStudioStroke.ts` | `restoreAquarelleRecordTimeline` rebuilds runtime stroke copying `engine.colorStops` conditionally; `toStudioStroke` re-projects payloadTimeline with stops | WIRED | Conditional fresh copy in both `restoreAquarelleRecordTimeline` and `getRecordedAquarellePayload` |
| `probe.ts` | `baselines/color-stops.json` | color-stops scenario recorded by `run.mjs --gate color-stops --scenario color-stops`, checked by `compare.mjs color-stops` and `harness.test.ts` | WIRED | Probe ran live (headless Chrome); baseline matches all 12 compared fields; 5 harness tests pass |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
| -------- | ------------- | ------ | ------------------ | ------ |
| `PhysicsPaintStudio.tsx` move handler | `hex` from `sampleAquarelleStackColorGrid` (frozen paintCanvas snapshot + beneath + photo sampler) | Real canvas pixel grid sample, not a literal | Yes — pointer position + frozen canvas | ✓ FLOWING |
| `AquarelleCanvasLayer.tsx` stop recorder | `strokeColorStops` | `registerAquarelleColorStopSink` sink fed by `pushAquarelleColorStop(hex)` from the move handler | Yes — live hex stream + engine queue index | ✓ FLOWING |
| `engineAdapter.ts` `resolveStrokeColorFeed` | `colors` / `step` | `stroke.colorStops` anchors + `resolveStrokeColors` base | Yes — per-sample Pigment list from real anchors | ✓ FLOWING |
| `Engine.ts` `pigmentAt` | `pigFrom`/`pigTo` | `advanceSample` from queued Sample `pig` + `pigStep` | Yes — real queue payload | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| -------- | ------- | ------ | ------ |
| Package payload/engine/adapter colorStops suite | targeted `vitest run` on `colorStops.test.ts`, `engineScriptPigment.test.ts`, `engineAdapter.test.ts` (+related) | 97 passed, 8 skipped | ✓ PASS |
| Package full suite | `pnpm --dir packages/efx-watercolor exec vitest run` | 77 files, 1925 passed, 8 skipped | ✓ PASS |
| App targeted suites (7 files incl. codec/Roto/record/auto-color button) | targeted `vitest run` | 629 passed | ✓ PASS |
| App targeted suites (7 files incl. timeline codecs/snapshot/picker/palette/right panel) | targeted `vitest run` | 364 passed | ✓ PASS |
| App typecheck | `pnpm --dir app exec tsc --noEmit` | exit 0 | ✓ PASS |
| App full suite | `pnpm --dir app exec vitest run --reporter=dot` | 526 passed, 2 failed, 2 skipped files; 11358 passed, 9 failed, 1 skipped, 96 todo | ✓ PASS (failures only in allow-listed pre-existing `PhysicsPaintReferenceGhost.test.ts` + `projectIoFailureDialog.test.ts`) |
| Harness color-stops pins | `vitest run -t color-stops` in medium-engine | 5 passed, 254 skipped | ✓ PASS |

### Probe Execution

| Probe | Command | Result | Status |
| ----- | ------- | ------ | ------ |
| color-stops scenario | `node run.mjs --gate color-stops --scenario color-stops` then `node compare.mjs color-stops` | PASS all 12 baseline fields equal, exit 0; rows: segmentColour (left redShare 0.9947, right blueShare 0.5328, far all 0) pass; replayDigest (digestA = digestB = 32675d53, noStops 4fd40422 differs) pass; liveVsReplay (liveDigest = replayDigest = 32675d53, digestsEqual true) pass | ✓ PASS |
| neutral-identity regression | `node run.mjs --gate neutral-identity` + `compare.mjs neutral-identity` | PASS 12/12 | ✓ PASS |
| blender regression | `node run.mjs --gate blender` + `compare.mjs blender` | PASS 12/12 | ✓ PASS |
| watercolor-50 regression | `node run.mjs --gate watercolor-50 --size 1080` + `compare.mjs` | PASS 12/12 | ✓ PASS |

### Requirements Coverage

Quick task — no `REQUIREMENTS.md` phase mapping applies. SPEC contract areas map to truths: pref/menu → T1; trigger/frozen base/live switch → T2-T4; record/carriers/codec → T5; replay → T6; probe/identity → T7; docs/gates/SUMMARY → T8. SPEC acceptance rows 1-8 are live UAT (human) — PENDING, listed under Human Verification Required.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| — | — | Debt-marker gate: `grep -n -E '\b(TBD|FIXME|XXX)\b'` over all phase-modified non-test files | — | No matches (exit 1) — clean |
| — | — | Stub scan: no placeholder/empty implementation in phase-modified files; tests + probes exercise all new symbols | — | Clean |

### Human Verification Required

Live UAT per SPEC "Acceptance — live UAT (human)" (rows 1-8, all recorded PENDING in SUMMARY.md; artist/UX authority):

#### 1. Two-colour sweep re-samples by segments

**Test:** Auto-color ON, Re-sample ~60 px; sweep the pen across two colour areas (e.g. red left, blue right)
**Expected:** the stroke starts in the colour under the press and turns to the colour it passes over — the colour changes by segments along the stroke
**Why human:** live pen gesture over the canvas; segment feel and switch timing are artist UAT.

#### 2. Default Re-sample 0 press-only regression

**Test:** Re-sample 0 (default)
**Expected:** the stroke is one colour sampled at press — today's behaviour untouched
**Why human:** live regression check of default feel.

#### 3. Blank / transparent paper sweep

**Test:** Sweep over blank / transparent paper
**Expected:** keeps the current colour — never black
**Why human:** live canvas content under the pointer.

#### 4. Painted texture / mixed colours sweep

**Test:** Sweep over a painted texture / mixed colours
**Expected:** the colour follows the grid average under the pointer as the pen travels
**Why human:** live visual colour-follow on real painted content.

#### 5. Photo source switch

**Test:** Photo source (Canvas vs Photo)
**Expected:** the re-sample follows the selected source (photo wins where the photo has a pixel; the canvas law elsewhere)
**Why human:** live Photo-reference modal source switch with a real photo.

#### 6. Replay live = committed

**Test:** Undo / redo, leave-reopen, forced re-render, Play Script bake
**Expected:** the stroke replays the exact colour segments — live = committed
**Why human:** end-to-end live-vs-committed visual replay in the app (probe digests already prove engine-level parity).

#### 7. Non-continuous stroke untouched

**Test:** Another stroke / another tool afterwards
**Expected:** the non-continuous stroke records no stops; every existing law byte-identical
**Why human:** live multi-stroke regression session.

#### 8. Menu row + OFF stops sampling

**Test:** Auto-color menu
**Expected:** the Re-sample row shows and persists; turning Auto-color OFF stops all sampling
**Why human:** live menu interaction and persistence across reload.

### Gaps Summary

No gaps. All 8 must-have truths are VERIFIED against the codebase (not SUMMARY claims), all 14 artifacts pass existence/substance/wiring/data-flow checks, all 6 key links are WIRED, the color-stops probe executes and matches its recorded baseline with all 12 compared fields equal, all regression probes and the full package suite are green, app tsc is clean, and the app suite's only failures are the two allow-listed pre-existing files. The 8 SPEC acceptance rows remain PENDING as live UAT — the artist's live verification is the only outstanding item, which drives `human_needed`. One wording note: must-have truth 7's parenthetical `(createAquarelleBake frameCount 1 encodeWebp)` is stale relative to the plan's own detailed §7 spec (scripted live-swap vs `adapter.applyStroke` replay with `digestCanvas(engine.exportCanvas('transparent', true, true)).digest`); `createAquarelleBake` replays via `adapter.applyStroke` (`aquarelleBake.ts:1519`), so live-vs-bake parity holds in substance. Also noted: `261227-ikj-SUMMARY.md` is untracked in git (`??`) — left for the orchestrator to commit.

---

_Verified: 2026-12-27T14:02:45Z_
_Verifier: Claude (gsd-verifier)_
