---
status: resolved
goal: find_and_fix
trigger: "Playscript preparing + fausse progression — Play Script: after Run Script, 'Preparing Play Script…' runs for minutes while the rendering itself is fast. The progress bar is not a real progression — indeterminate during preparation, then stuck at full. Why does preparation take minutes instead of playing the rendering directly? Find where the time goes between confirm and the first rendered frame and what the progress bar reflects."
created: 2026-12-24T00:00:00Z
updated: 2026-12-24T10:40:00Z
---

# Debug Session: playscript-preparing-progress

## Symptoms

- expected_behavior: "Rendering should play directly after Run Script confirm; the progress bar should reflect real preparation progress, and preparation should not take minutes when the rendering itself is fast."
- actual_behavior: "'Preparing Play Script…' runs for minutes after Run Script confirm; the rendering itself is fast. The progress bar is indeterminate during preparation, then stuck at full."
- error_messages: "No errors seen (user confirmed; console clean during the wait)."
- timeline: "User believes this appeared as scripts accumulated many new settings/features and refactorings since Phase 64 with medium paint. Regression over time, not always present."
- reproduction: "Studio Play Script → Run Script → confirm → 'Preparing Play Script…' for minutes. Duration scales with document content: user observed it increases when the script is static because it replays the whole script at each frame, and preparation also increases with large stroke counts."
- user_hypothesis_labeled: "Not a prescription — hypothesis to test/falsify: the non-lean authority round trips around the bake serialize per-frame pixel payloads over the bridge, and preparation having no progress signal by construction."

## Guardrails

- Measure first: instrument/measure where time goes between confirm and the first rendered frame before proposing a fix.
- No behaviour change beyond what the evidence proves.
- Keep the authority/settlement contracts intact.

## Current Focus

- hypothesis: "CONFIRMED. Play's aquarelle bake never yields to the host between engine ticks. `bakeAquarelleScript` passed no `yieldToHostMs`, so `sliceMs = 0` and `sliceNow()` is a no-op; the only per-stroke yield (`reportFed`) is guarded by `frameSpan === 1`; and all frame replays are pre-chained on `adapterChain` (microtasks), so the whole bake runs in one unbroken microtask drain. With `paintSeedVariation` ON (saved dialog default true), the bake is `count` (20) from-scratch salted replays of the whole script (progressive = prefix replays ≈10.5× OFF sample ticks; static = 20× whole script), each replay re-ticking the engine per sample — measured seed cost 1.8 s / 240 samples → minutes. The browser cannot paint during the drain, so the dialog stays at the last painted state ('Preparing Play Script…' indeterminate — the `phase='rendering'` write never paints), then jumps to a full bar during committing/regenerating."
- test: "TDD GREEN: (1) controller bake test asserts Play forwards a positive `yieldToHostMs` in the `createAquarelleBake` options (was `undefined` → RED, now 8 → GREEN); (2) package test: a multi-replay ON progressive bake with a time-burning fake adapter yields host macrotasks when `yieldToHostMs` is set (salts [0..3], resets 3 kept)."
- expecting: "GREEN — 15/15 controller bake tests, 60/60 aquarelleBake tests, 15/15 liveSeed tests, 373/373 related Play Script suites, app + package `tsc --noEmit` clean."
- next_action: "CLOSED — live UAT APPROVED by the artist 2026-12-24: the Play Script dialog now shows an advancing determinate 'Rendering k / N' bar during the bake instead of a frozen 'Preparing Play Script…' indeterminate bar."
- reasoning_checkpoint: "Minutes = paintSeedVariation ON replay count × per-replay sample ticks (authority payload and skipTicks both measured negligible). Fake progression = zero host yields during the bake (sliceMs 0 + reportFed frameSpan===1 guard + microtask-chained replays). Fix = forward yieldToHostMs: 8 (same LIVE-SEED constant); yields land between samples/ticks in manual mode so baked bytes are untouched."
- tdd_checkpoint: "RED confirmed (controller option assertion: expected undefined to be type of 'number') → fix applied → GREEN (controller bake 15/15, package bake+liveSeed 75/75, related Play Script suites 373/373, typecheck clean)"

## Evidence

- timestamp: 2026-12-24T10:50:00Z
  source: "app-config.json (user machine) — Play Script dialog defaults"
  finding: "playScriptDialogDefaults.paintSeedVariation = true, mode = 'progressive', motion {deformation:40, position:1, rotation:3, scale:3}, max = false, repeatText '1'. Every Play confirm therefore runs the ON path in bakeProgressive (count = layer capacity = 20 for the user's layer)."
- timestamp: 2026-12-24T10:52:00Z
  source: "physicsPaintRotoPlayScriptController.ts confirmGeneration 3715/3825/3830/3834 + bakeAquarelleScript 2719-2768"
  finding: "Between confirm and first rendered frame the dialog sets phase='preparing', progress=null, status='Preparing Play Script…' (3715), awaits full authority, loadSnapshot, writes phase='rendering' / progress={0,count} (3825), then `await bakeAquarelleScript` completes the ENTIRE bake before commit-check (3834) and publication. Progress can only move through the bake's onCommit per committed frame."
- timestamp: 2026-12-24T10:54:00Z
  source: "physicsPaintRotoPlayScriptController.ts 2719-2768 — Play createBake options"
  finding: "options contain width, height, paper, encodeWebp, compositePhotoPlacements, depositPhotoRelief, frameCount, optional paintSeedVariation + onDiagnostics, poseFrame, onCommit, onStrokeFrameAnchors. NO yieldToHostMs (confirmed: `yieldToHostMs` occurs nowhere under app/)."
- timestamp: 2026-12-24T10:56:00Z
  source: "packages/efx-watercolor/src/bake/aquarelleBake.ts 667-773, 680-684, 692-710, 721-750, 1095-1112"
  finding: "sliceMs = options.yieldToHostMs ?? 0 → sliceNow() no-ops. feedSliced takes the single-call path when sliceMs<=0; stepGap and applySettle skip slicing. The only other yieldToHost() is reportFed (772, 'Play's multi-frame bakes already yield per captured frame'), guarded by frameSpan === 1 — never true for Play (frameCount = count >= 2) or OFF static (its yields do fire, frameSpan 1). The stated assumption is false: there is no per-captured-frame yield."
- timestamp: 2026-12-24T10:58:00Z
  source: "aquarelleBake.ts 1114-1258 (frame loop + scheduleAdapter host.submit) + bakeHost.ts 1-269 + physicsPaintRotoPlayScriptController.ts encodeAquarelleWebpFrame (~4218)"
  finding: "All frame promises are chained upfront on adapterChain (scheduleAdapter .then chain). Work per frame awaits only resolved/microtask promises (walkWindow → feedSliced/stepGap/applySettle; sliceMs 0 → no host yield). host.submit use Effect v4 microtask programs. produce awaits framePromise → pose → encodeWebp = Tauri invoke (macrotask). So every replay runs in one unbroken microtask drain; the browser cannot paint until all replays finish. Last painted state is the pre-drain 'Preparing Play Script…' indeterminate bar. Commits then land after encode IPC responses (fast) → progress jumps to full; committing/regenerating phases keep progressValue={count,count} (full bar)."
- timestamp: 2026-12-24T11:00:00Z
  source: "bakeProgressive ON branch 1145-1166 + runVariationBake measurement in aquarelleBake.test.ts 1590-1624"
  finding: "ON progressive: for output frame j, resetSheet (j>0), setPaintSeedFrame(j), replay windows 0..j; static: replay all windows every frame; settle on static || final. Replay count = count (20 for user's layer) for both modes. Sample ticks: script 3aedd9f3 has 36 strokes / 690 points; progressive sum of window prefixes ≈ 10.5× OFF sample ticks; static = 20× whole script. Measured seed cost 1.8 s / 240 samples (aquarelleSeed.ts:106 comment) → whole-script replay ≈ 3–5 s → progressive ≈ 50–100 s, static ≈ 100–200 s = 'minutes'."
- timestamp: 2026-12-24T11:02:00Z
  source: "aquarelleSeed.ts:106 (yieldToHostMs: 8 LIVE-SEED precedent) + liveSeed.test.ts:139 + aquarelleBake.test.ts 1819-1869"
  finding: "The codebase already fixed the exact same freeze for LIVE-SEED by passing yieldToHostMs: 8: 'the replay ran with no macrotask gap at all (measured 1.8 s @ 240 samples, scaling with the script) and the Studio froze solid after every lift and frame change.' Yields land between samples/ticks in manual mode, so bytes are untouched. Option is opt-in; Play/commit never passed it."
- timestamp: 2026-12-24T11:04:00Z
  source: "PhysicsPaintPlayScriptDialog.tsx 253-262, 523-530"
  finding: "progressValue non-null → determinate `<progress max={total} value={completed}>`; null + progressBusy (canCancel || preparing/committing/regenerating) → indeterminate `<progress>`. During preparing progress is null → indeterminate; during committing/regenerating progress is {count,count} → full determinate bar. Status text follows status.value."
- timestamp: 2026-12-24T11:06:00Z
  source: "user project v2.1.1-phase-67.mce — layer aa5ac999 + scripts"
  finding: "capacity 20, 2 key records (220,544 B + 88 B webp); script 3aedd9f3 = 36 strokes / 690 pts / ticks sum 655, recordedOrder span 126,892,105 ms (~35 h: two stale gaps, today's cluster ~26 s). Count = 20 explains 'scales with stroke counts' and 'static replays whole script at each frame' (ON static)."
- timestamp: 2026-12-24T11:08:00Z
  source: "261030-v1t SUMMARY + 261030-v1t option test in physicsPaintRotoPlayScriptController.bake.test.ts 750-806"
  finding: "ON cost projection (~1.75× progressive) was measured on a fake WITHOUT the skip seam where idle gaps dominate. With the real skip seam (skipTicks measured 7.6M iterations ≈ 7 ms), sample ticks dominate → progressive ≈ 10.5×, static 20×. The accepted design (from-scratch salted replay per frame) is what turns preparation into minutes; it is intentional and pixel-affecting, not a bug to change."

## Eliminated

- "Non-lean authority round trips (user's labeled hypothesis): falsified as the minutes cause. Confirm authority payload = 2 records (220,544 B + 88 B) → base64 ≈ 5.1 ms, JSON ≈ 0.3 ms; 15 s timeout never near. openConfirmation already uses lean identitiesOnly; confirm/commit-check full but tiny. ports.log writes to the UI capsule, not console — explains 'console clean'."
- "35 h recordedOrder gaps in script 3aedd9f3: skipTicks loop is clock-only (engineAdapter.ts 687-695); benchmarked 7.6M iterations ≈ 7 ms per replay → ~140 ms across 20 replays. Not the minutes."
- "render-split capture JSON (/tmp/efx-aquarelle-render-split.json): no script-bake / Play Script events — the capture only instruments live aquarelle routes; absence is not evidence of a missing bake."
- "The engineAdapter constructor / dynamic import: synchronous factory; `new WatercolorEngine` init is ms-scale. Not the minutes."

## Root Cause

Two coupled causes, both proved by code path + measurements:

1. **Where the minutes go.** The saved Play Script dialog defaults have `paintSeedVariation: true`
   (`app-config.json` `playScriptDialogDefaults`), so every Play/Run confirm bakes with
   `bakeProgressive` ON: `frameCount = count` (layer capacity, 20 for the user's layer) and
   each output frame j is its OWN from-scratch salted replay — progressive replays windows 0..j
   (Σ prefix = ~10.5× the OFF sample ticks), static replays the whole script every frame (20×).
   Every sample ticks the engine (`engine.tick(HOST_DT)`); the user's script 3aedd9f3 has
   36 strokes / 690 points / ticks sum 655. Measured seed cost is 1.8 s / 240 samples
   (`aquarelleSeed.ts:106` comment) → whole-script replay ≈ 3–5 s → progressive ≈ 50–100 s,
   static ≈ 100–200 s = "minutes". The release projection in 261030-v1t (1.75× progressive)
   was measured on a fake WITHOUT the skip seam where idle gaps dominated; the real adapter's
   skip seam makes sample ticks dominate → the real multiplier is ~10.5× / 20×. This is the
   accepted ON design (pixels depend on it) — not changed.
2. **Why the bar is fake.** `bakeAquarelleScript` passed no `yieldToHostMs` (sliceMs = 0 → every
   slicing branch is a no-op) and the only other `yieldToHost()` in the replay (`reportFed`) is
   gated on `frameSpan === 1` — never true for Play. All frame promises are pre-chained on
   `adapterChain` and await only resolved/microtask promises; host `submit` is an Effect v4
   microtask program; `encodeWebp` is a Tauri invoke (macrotask). The whole bake therefore runs
   in ONE unbroken microtask drain: the browser cannot paint, `confirmGeneration`'s
   `phase='rendering'` / `progress={0,count}` write (line 3825) never paints, and the dialog
   stays on the last painted pre-drain state — 'Preparing Play Script…' with the indeterminate
   `<progress>` (progress is null). After the drain the encode IPC responses land fast (the
   rendering itself is fast), commits fire in a burst → the bar jumps to full and stays full
   through committing/regenerating (`progressValue={count,count}` renders a full determinate bar).

## Fix

- `app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts`
  `bakeAquarelleScript` → `createBake` options: add `yieldToHostMs: 8` (same constant as the
  LIVE-SEED slicing fix, `aquarelleSeed.ts:106`). `sliceNow()` now yields to the host via
  MessageChannel every ~8 ms during `feedSliced` / `stepGap` / `applySettle`, so the browser
  can paint 'Rendering k / N' and the determinate bar advances with real commits, and Cancel /
  input stay responsive. Yields land between samples/ticks with the engine in manual mode →
  baked bytes and tick counts unchanged (existing OFF/ON byte and tick pins stay green).
- `packages/efx-watercolor/src/bake/aquarelleBake.ts`: corrected the two stale comments that
  claimed Play never passes the option / Play's multi-frame bakes already yield per captured
  frame (the latter was false).
- Tests:
  - `app/.../physicsPaintRotoPlayScriptController.bake.test.ts`: new test "forwards a positive
    yieldToHostMs in both modes so the bake slices to the host" (4 scenarios: progressive/static
    × paintSeedVariation off/on) — RED before the fix (undefined), GREEN after.
  - `packages/efx-watercolor/src/bake/aquarelleBake.test.ts`: new test "runs host macrotasks
    DURING an ON multi-frame bake when yieldToHostMs is set" (4-frame progressive ON, 3 ms
    time-burning adapter, setInterval host-turn counter) — pins hostTurns > 0 and salts
    [0,1,2,3] + resets 3.

## Resolution

root_cause: >-
  Play's aquarelle bake never yielded to the host: bakeAquarelleScript passed no yieldToHostMs
  (sliceMs 0 → all slicing no-ops), reportFed's yield is gated on frameSpan === 1, and every
  frame replay is pre-chained on adapterChain as microtasks — so the entire bake (which, with
  paintSeedVariation ON (saved dialog default true), is count (=20) from-scratch salted replays
  of the whole script: progressive ≈10.5× OFF sample ticks, static 20×, each sample ticking the
  engine → minutes on a 690-point script) ran in one unbroken microtask drain. The browser
  could not paint: the dialog stayed at the last painted pre-drain state ('Preparing Play
  Script…' indeterminate bar), then the fast encode/commit burst jumped the bar to full
  (committing/regenerating phases render progressValue {count,count} as a full bar). The user's
  non-lean authority-payload hypothesis was falsified by measurement (2 records 220 KB + 88 B →
  base64 ~5.1 ms); the 35 h recordedOrder gaps cost ~7 ms per replay (skipTicks clock-only).
fix: >-
  Forward yieldToHostMs: 8 (the LIVE-SEED slicing constant) in the Play bake's createBake
  options in bakeAquarelleScript so sliceNow() yields to the host every ~8 ms inside feedSliced,
  stepGap and applySettle; the dialog now paints 'Rendering k / N' with a determinate bar
  advancing with real commits and stays responsive. Yields land between samples/ticks in manual
  mode, so baked bytes and tick counts are untouched (OFF/ON pins green). Corrected the two
  stale comments in aquarelleBake.ts that claimed Play never passes the option / already yields
  per captured frame.
verification: >-
  TDD RED confirmed first (controller option assertion failed: expected undefined to be type of
  'number'). After the fix: controller bake suite 15/15, watercolor bake suite 60/60, liveSeed
  15/15, related Play Script suites 8 files / 373 tests passed, app tsc --noEmit and package tsc
  --noEmit clean. Live visible UAT APPROVED by the artist 2026-12-24 (Run Script on the
  36-stroke project: advancing 'Rendering k / 20' determinate bar instead of the frozen
  'Preparing Play Script…' indeterminate bar).
files_changed:
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.ts
  - app/src/components/physic-paint/roto/physicsPaintRotoPlayScriptController.bake.test.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.ts
  - packages/efx-watercolor/src/bake/aquarelleBake.test.ts
goal: find_and_fix
tdd: yes
cycles: 1 (investigation) + 1 (fix)
specialist_review: none (TDD mode)
prevention: "why not caught: 261030-v1t's cost projection was measured on a fake adapter without the skip seam (1.75×) and the LIVE-SEED slicing test only covered frameCount 1, so neither the real multi-replay cost nor the missing host yield on multi-frame bakes was pinned; guard: controller option test pinning yieldToHostMs on Play bakes + package slicing test on a multi-frame ON bake."
uat: "APPROVED 2026-12-24 — artist live UAT (verbatim: 'approbated UAT !'): the Play Script dialog advances a determinate 'Rendering k / N' bar during the bake instead of a frozen 'Preparing Play Script…' indeterminate bar."

## Artist UAT (APPROVED 2026-12-24)

Live, native, on the 36-stroke project: Run Script → the Play Script dialog shows a determinate
'Rendering k / N' bar advancing with real commits during the bake, then plays the rendered
result. Artist verbatim: "approbated UAT !".

