---
status: resolved
goal: find_and_fix
trigger: "régression distribution 1 stroke/frame in studio playscript — Play Script regression: a script of 3 strokes over 20 frames now plays one stroke per frame. Before, each stroke's drawing steps were spread progressively across all frames (steps distributed to fill the whole span → smooth animation). Restore the progressive distribution."
created: 2026-12-24T10:46:38Z
updated: 2026-12-24T12:30:00Z
---

# Debug Session: playscript-stroke-distribution

## Symptoms

- expected_behavior: "Each stroke is decomposed into several segments (drawing steps) so the stroke construction plays progressively across the frame span: stroke by stroke over all frames, each stroke's animation spread over the full duration of the frames to fit all strokes. A 3-stroke / 20-frame script should animate the stroke construction smoothly across all 20 frames."
- actual_behavior: "A 3-stroke / 20-frame script now plays one stroke per frame. Each stroke is a single step (not decomposed into segments), so the progressive distribution collapsed. Confirmed by user 2026-12-24."
- error_messages: "None observed (user confirmed)."
- timeline: "Unknown — user could not say when it broke. Output frames recovered on disk for runs at 10:09/10:10/10:11 local (pre-fix code) and 11:38 local (static mode, post-fix)."
- reproduction: "Studio Play Script with 3 strokes over 20 frames → play/run → one stroke per frame is shown instead of progressive stroke construction."

## User instructions (data — not prescriptions)

- Verify FIRST on a real script which scheduler path the bake takes (timed vs fallback) and what the stored ticks, recordedOrder and playFrame hold.
- Labelled hypothesis (to test/falsify): fallback anchors at min(frameSpan-1, playFrame) with playFrame being an absolute app frame, or pointTicks lost on restore collapse the timeline.

## Guardrails

- Do not change the stroke payload format.
- Keep the timed/fallback parity rules.
- Verify before/after on a 3-stroke/20-frame script.

## Evidence

- timestamp: 2026-12-24T11:55:00Z
  source: "real scripts on disk — v2.1.1-phase-67.mce/scripts/*.efx-roto-script.json (3 library scripts)"
  finding: "Stored data is intact: every non-dry stroke carries ticks>0, recordedOrder (ms epoch), playFrame 0 (626f9393, 6 strokes) or 1 (9626b889, 4 strokes; 3aedd9f3, 34 strokes), and pts[].tick (raw 60 Hz ticks, nondecreasing). Dry events carry engine.kind='dry' (excluded from strokes)."
- timestamp: 2026-12-24T11:56:00Z
  source: "probe test — decodeStudioScriptSnapshot on scripts/aa5ac999.../47850a21...-v1.snap"
  finding: "The restored snapshot (.snap v5, AQTL body) decodes with point ticks intact (0,1,1,2,... last=29 etc.), recordedOrder and playFrame preserved. 19 events: 2 dry + 6 strokes pf0 (626f9393 content) + 11 strokes pf1 (painted 10:55 local). No tick loss on restore."
- timestamp: 2026-12-24T11:57:00Z
  source: "simulation of buildRecordedTimeline (aquarelleBake.ts 575-596) on all 3 scripts"
  finding: "All scripts take the TIMED path (recordedOrder finite >0, ticks numeric). beginTicks: 9626b889=[0,195,483,730] endTicks=[99,286,527,749] timelineEnd=968; 626f9393=[0,190,457,535,640,780], timelineEnd=956; 3aedd9f3 34 strokes b0..b1613, timelineEnd=1832. sampleTicks monotonic in all."
- timestamp: 2026-12-24T11:58:00Z
  source: "probe test — createAquarelleBake(adapter trace) on real events, frameCount 20 (current HEAD, OFF path)"
  finding: "Current bake code distributes PROGRESSIVELY: 9626b889 f0 s0:14, f1 s0:28, ... f7 s0:100+s1:9 ...; 626f9393 f0 s0:6, f1 s0:11 ... f5 s0:31+s1:1 ... (sample-count windows, 261019b law). 60/60 aquarelleBake tests pass."
- timestamp: 2026-12-24T11:59:00Z
  source: "probe test — same bake with ALL pts[].tick=0 on 626f9393, frameCount 20"
  finding: "All-zero point ticks collapse the timed sample windows to WHOLE STROKES: f0..f4 s0:31 (complete), f5..f8 s0+s1, f9-10 +s2, f11-13 +s3, f14-15 +s4, f16-19 all — 'one stroke per frame'."
- timestamp: 2026-12-24T12:00:00Z
  source: "simulation of fallback schedule (buildProgressiveStrokeSchedule) with playFrame anchor K on 626f9393 / count 20"
  finding: "Fallback with anchors K>=14 collapses to 14 BLANK frames then whole strokes one per frame (f14 s0 complete, f15 s0+s1, ... f19 all). K=0 (stored pf0) gives progressive 6/4/2/2/3/3-frame spans; 9626b889 K=1 gives progressive spans — fallback is NOT collapsed for the stored playFrame 0/1."
- timestamp: 2026-12-24T12:01:00Z
  source: "baked frame images recovered from frames/aa5ac999.../ (PIL pixel analysis)"
  finding: "Morning outputs (10:09:27 19 files, 10:10:09 19 + 10:10:34 1, 10:11:53 10) show WHOLE STROKES per frame: e.g. 10:10 smallest frames carry the complete orange stroke (y 0.19..0.79 = full stroke span) — NOT partial arcs. 10:09:27 batch = 19 near-identical final-state frames (static-like). 10:10 batch = 4 orange-only + 8 orange+blue (blue growing) + 6 blank(white) frames. 10:11:53 (count 10, 9626b889): 3x stroke0 only + 2x s0+s1 + 2x all + 3 blank."
- timestamp: 2026-12-24T12:02:00Z
  source: "app-config.json (Application Support/com.efxlab.motion-editor) mtime 11:38 local"
  finding: "playScriptDialogDefaults: paintSeedVariation=true, mode='static' (last written 11:38, i.e. the 11:38 run was static). countText default in controller is '3'; 10:10 run wrote 20 frames (count 20). The 11:38:32 run = 8 static frames (complete drawings)."
- timestamp: 2026-12-24T12:03:00Z
  source: "git log"
  finding: "Only Play-path change since the 11:35 fix window: f0498057c (yieldToHostMs: 8 forward + comment-only bake diff). Before that, last code commit bff026850 (docs only). 261019b sample-progress law landed 2026-10-19 (d4de2df66)."
- timestamp: 2026-12-24T12:04:00Z
  source: "packages/efx-watercolor/dist (built 23 Dec 18:32) + app wiring"
  finding: "dist bundle contains the same scheduler (drawFrameSpan/sampleTicks/paintSeedVariation/yieldToHostMs) — not a stale-build explanation."

## Eliminated

- "pointTicks lost on restore: falsified on the real .snap (decode preserves pts[].tick) and on persistedRotoScriptToRuntime (probe printed ticks intact)."
- "timed path broken on the stored scripts: falsified — buildRecordedTimeline succeeds and the current bake distributes progressively on the real script events."
- "stale dist bundle: falsified — dist build 23 déc 18:32 contains the same scheduler code."

## Evidence (live repro, 12:02 run)

- timestamp: 2026-12-24T12:05:00Z
  source: "user checkpoint — repro details"
  finding: "Script V2.1.1-PHASE-67-LAYER 1-1 (= 9626b889, 4 strokes, playFrame 1), Motion (progressive), count 20, run on the fixed build. User observed: frames 0-6 empty; first stroke whole at frame 7; second whole at 17."
- timestamp: 2026-12-24T12:06:00Z
  source: "layer JSON after the 12:02 run — appFrame→keyId mapping + loopClip"
  finding: "loopClip: mode progressive, scriptId 9626b889, paintSeedVariation true, 20 keys, start 0. Frames by appFrame (pixel analysis): f0-f6 ALL BLANK (92 B); f7-f13 S0 only, complete (blue ~2800 px, level); f14-f16 S0+S1 complete (yellow ~1850); f17-f18 +S2 complete (orange ~190); f19 ALL incl S3. Starts [7,14,17,19], every stroke whole at its start frame."
- timestamp: 2026-12-24T12:08:00Z
  source: "sample-split simulation vs observed"
  finding: "The timed sample split (drawFrameSpan 19, 257 samples) completes S0 at f7, S1 at f14, S2 at f17, S3 at f18 — matches the observed COMPLETION frames [7,14,17] exactly. The feeding law is CORRECT; only the PARTIAL strokes are missing (f0-6 blank instead of 14..95 pts of S0) and S3 slips to f19 (its scriptEnd merge needs one more tick)."
- timestamp: 2026-12-24T12:10:00Z
  source: "Engine.ts — layerStrokeActive / openLayer / commitLayer / drawDisplay / exportCanvas (261125-kvl; 261128-r9p; 261208-ize)"
  finding: "ROOT CAUSE. layerStrokeActive: !smoothRelief && (edgeFade>0 || edgeBlur>0 || motion) && tool==='brush' && isBristleResponse(brush) — TRUE for 9626b889's strokes (brushId bristle-round, edgeFade 2). The stroke paints into the per-stroke Edge layer until commitLayer() merges it at stroke END. drawDisplay: layerLive = (target === null && layerOpen ...) — the ON-SCREEN render shows the layer; every EXPORT (readback → drawDisplay with a non-null target, i.e. exportCanvas → captureFrame) structurally never binds the layer. The bake captures mid-stroke → a partially fed stroke (still open) is INVISIBLE. At scriptEnd the merge runs one tick later → the stroke appears whole on the next capture. So the sample-split frames show only completed strokes: blanks until the first stroke ends, then whole strokes."
- timestamp: 2026-12-24T12:12:00Z
  source: "headless-Chrome probe — probe/open-layer-capture (real WebGL2 engine)"
  finding: "BEFORE: partial feed (8/16 samples) → exportCanvas('transparent') = 0 painted px (the bug). AFTER fix: includeOpenLayer readback 5198 px; adapter.captureFrame() 5198 px; after scriptEnd + ticks the default (stroke-only) export = 9901 px (merge landed). Verdict: OPEN-LAYER CAPTURE PROVED."

## Root Cause

The per-stroke Edge layer (261125-kvl): a bristle-response stroke with edgeFade > 0
(or edgeBlur > 0 / motion) paints into an open layer that only merges into the
sheet at stroke END (commitLayer). `drawDisplay` binds that layer only for the
on-screen render (target === null); every export readback is stroke-only by
design. The Play bake captures each output frame via `exportCanvas('transparent')`
while strokes are PARTIALLY fed — so the partial stroke is invisible until its
scriptEnd merge (one tick later). Result: the correct sample-split distribution
renders as whole strokes popping in at their completion frames (blanks until the
first stroke completes).

Regression window: real for any bristle-response brush with edgeFade > 0 since the
Edge-layer path (2026-11-25) / the shared Medium routing (261209-fze). Watercolor
(wc/*) brushes were never affected (layerStrokeActive false).

## Fix (tdd_mode; pin tests + probe)

- `packages/efx-watercolor/src/playground/Engine.ts`: `exportCanvas(background,
  texture, includeOpenLayer = false)` → `readback(..., includeOpenLayer)` →
  `drawDisplay(..., includeOpenLayer)`; `layerLive = (target === null ||
  includeOpenLayer) && this.layerOpen && ...`. Default false keeps every other
  export stroke-only (byte-identical).
- `packages/efx-watercolor/src/adapter/engineAdapter.ts`: `captureFrame()` →
  `engine?.exportCanvas('transparent', true, true)` (the bake's live-screen
  capture — the only caller of adapter.captureFrame).
- Tests: `src/adapter/captureOpenLayer.test.ts` (5 source pins); probe
  `probe/open-layer-capture/{probe.ts,run.mjs}` (headless Chrome, real engine).
- Rebuilt `packages/efx-watercolor/dist` (tsup) — the app consumes the dist.
- Full package suite: 1783 passed / 8 skipped; app Play Script controller bake
  tests 15/15; package tsc clean.

## Root Cause

The per-stroke Edge layer (261125-kvl): a bristle-response stroke with edgeFade > 0
(or edgeBlur > 0 / motion) paints into an open layer that only merges into the
sheet at stroke END (commitLayer). `drawDisplay` binds that layer only for the
on-screen render (target === null); every export readback is stroke-only by
design. The Play bake captures each output frame via `exportCanvas('transparent')`
while strokes are PARTIALLY fed — so the partial stroke is invisible until its
scriptEnd merge (one tick later). Result: the correct sample-split distribution
renders as whole strokes popping in at their completion frames (blanks until the
first stroke completes).

Regression window: real for any bristle-response brush with edgeFade > 0 since the
Edge-layer path (2026-11-25) / the shared Medium routing (261209-fze). Watercolor
(wc/*) brushes were never affected (layerStrokeActive false).

## Fix (tdd_mode; pin tests + probe)

- `packages/efx-watercolor/src/playground/Engine.ts`: `exportCanvas(background,
  texture, includeOpenLayer = false)` → `readback(..., includeOpenLayer)` →
  `drawDisplay(..., includeOpenLayer)`; `layerLive = (target === null ||
  includeOpenLayer) && this.layerOpen && ...`. Default false keeps every other
  export stroke-only (byte-identical).
- `packages/efx-watercolor/src/adapter/engineAdapter.ts`: `captureFrame()` →
  `engine?.exportCanvas('transparent', true, true)` (the bake's live-screen
  capture — the only caller of adapter.captureFrame).
- Tests: `src/adapter/captureOpenLayer.test.ts` (5 source pins); probe
  `probe/open-layer-capture/{probe.ts,run.mjs}` (headless Chrome, real engine).
- Rebuilt `packages/efx-watercolor/dist` (tsup) — the app consumes the dist.
- Full package suite: 1783 passed / 8 skipped; app Play Script controller bake
  tests 15/15; package tsc clean.

## Resolution

- uat: "APPROVED by the artist 2026-12-24 — live UAT on the 20-frame Motion Play
  of V2.1.1-PHASE-67-LAYER 1-1: strokes now draw progressively from frame 0."
- verification: "probe OPEN-LAYER CAPTURE PROVED (partial default export 0 px →
  includeOpenLayer 5198 px → adapter capture 5198 px → merged default 9901 px);
  package suite 1783 passed / 8 skipped; controller bake tests 15/15; tsc clean;
  live UAT approved."

## Current Focus

- hypothesis: "CLOSED — open Edge stroke layer invisible to exportCanvas; bake
  captureFrame saw no partial strokes (probe PROVED). Fixed via includeOpenLayer
  readback opt-in on the bake capture."
- next_action: "CLOSED — live UAT APPROVED by the artist 2026-12-24 (progressive
  stroke distribution restored)."

