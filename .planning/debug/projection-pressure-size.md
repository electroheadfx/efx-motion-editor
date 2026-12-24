---
status: resolved
goal: find_and_fix
trigger: "pression en mode Projection issue — Tip spacing Projection mode only: the stroke's impression never grows with pressure — I cannot paint at full size, full pressure or not. Brush and Spray modes are fine. Labelled hypothesis: Projection is stamp mode (tipOffset 0) — the stroke's ONE dab is the first-contact impression stamped with the touch-down sample's pressure (sizePr), and trace() suppresses every later dab, so pressure applied afterwards never reaches it. Guardrails: Brush/Spray behaviour unchanged; replay/re-render must stamp the same final impression."
created: 2026-12-24T12:08:33Z
updated: 2026-12-24T12:45:00Z
---

# Debug Session: projection-pressure-size

## Symptoms

- expected_behavior: "Both levers — in Projection mode the stroke's impression should grow with the pressure applied during the stroke (pen pressure) AND with the Render-tab 'Pressure size' lever (0–500 px); a full-pressure stroke paints at full size, matching Brush mode."
- actual_behavior: "Fixed at touch-down size — in Projection mode only, the impression never grows with pressure: it stays at the first-contact size; Brush and Spray modes are unaffected. User-confirmed 2026-12-24."
- error_messages: "No errors seen (user confirmed — no console errors or warnings)."
- timeline: "Always been this way — Projection mode never grew with pressure (user confirmed 2026-12-24)."
- reproduction: "Pen pressure in Projection — Studio brush with Tip spacing = Projection; vary pen pressure during a stroke (light → hard) — the impression stays at the touch-down size."

## User instructions (data — not prescriptions)

- Labelled hypothesis (to test/falsify): "Projection is stamp mode (tipOffset 0) — the stroke's ONE dab is the first-contact impression stamped with the touch-down sample's pressure (sizePr), and trace() suppresses every later dab, so pressure applied afterwards never reaches it."

## Guardrails

- Brush/Spray behaviour unchanged.
- Replay/re-render must stamp the same final impression.

## Evidence

- timestamp: 2026-12-24T12:20:00Z
  source: "Engine.ts trace() — stampMode law"
  finding: "Projection = stamp mode: `stampMode = surfaceStroke && (this.brush.tipOffset ?? 1) === 0` (surfaceStroke = brush tool + isBristleResponse + isSurfaceBristleResponse). Stamp mode suppresses every later dab (`} else if (!stampMode) {` at the two spawn sites, `holdTail ... && !stampMode`, dwell gated on `!bristleStroke`). The stroke's single impression is the first-contact `stampScripted(s, q.x, q.y, s.pr, 0, 0, 1, 0, q.w, 1)` in processInput's `!s.started` branch, with `s.pr = pressureOf(s, q.p)` and `s.sizePr = q.p >= 0 ? clamp(q.p,0,1) : 0` from the touch-down sample only. Confirms the labelled hypothesis: later pen-pressure samples never reach the stamped impression."
- timestamp: 2026-12-24T12:22:00Z
  source: "Engine.ts brushRadius / solidPressureRadius / brushes.ts"
  finding: "Both levers ride the same radius path: `brushRadius(pr, speed, widthFactor)` = size-interpolated base at `pr^pressureSize` + `solidPressureRadius(id, b.solidPressureSize ?? tuning.pressureSize, this.stroke?.sizePr ?? 0, docHeight)` for surface-bristle ids ('bristle-round' included). So stamping at a higher `(pr, sizePr)` grows the impression by pen pressure AND the Render-tab Pressure size lever."
- timestamp: 2026-12-24T12:24:00Z
  source: "RED test run — packages/efx-watercolor/src/playground/projectionPressureSize.test.ts (before fix)"
  finding: "11 failed / 4 passed. Pressure ramp [0.2,0.4,0.6,0.9,1.0] on a bristle-round tipOffset-0 brush: final impression stayed at pr 0.2 / radius of the touch-down (expected pr 1.0, 4 restores); ramp did not equal a full-pressure first-contact; history/engine anchors absent (restoreCurrent missing). Mouse sentinel, Brush/Spray unchanged and guard tests passed. Bug reproduced in a deterministic engine harness."
- timestamp: 2026-12-24T12:26:00Z
  source: "Engine.ts beginStep / engineAdapter replay feed"
  finding: "Per-stroke history step is opened on every scripted stroke (`stepRecording` true by default; aquarelleSeed disables then re-enables around its seed stroke). During replay/bake scriptBegin('Stroke') → beginStep → top step, so a history-based revert+re-stamp works identically live and in replay (determinism guardrail)."
- timestamp: 2026-12-24T13:38:00Z
  source: "GREEN test run — projectionPressureSize.test.ts (after fix)"
  finding: "15/15 passed: pressure ramp restores 4 times and ends at pr 1.0 with one stamp; ramp equals full-pressure first-contact; dip only grows on strictly higher samples (2 restores); flat pressure never restores; events sequence ['stamp','restore','stamp']; replay of the same pressures is deterministic; mouse sentinel / no step / non-top stroke never re-stamp; Brush and Spray modes take multiple dabs, 0 restores; History.restoreCurrent/isTop unit tests pass (multi-pool, multi-fb, boundary/null cases, step identity across undo/redo); source-law pins pass."
- timestamp: 2026-12-24T13:39:00Z
  source: "full package verification"
  finding: "efx-watercolor full suite: 71 files, 1778 passed / 8 skipped (0 failed) — engineTipOffset, solidMarker, solidTuning, coverageLifecycle, liveSeed, holdWet, relief, edgeRidge, lastTouch, solidPressureSize and bake suites all green. `tsc --noEmit` clean. `tsup` build success (dist rebuilt — the app consumes dist)."

## Root Cause

Projection is stamp mode (`tipOffset 0`): trace() allows exactly ONE dab per stroke — the
first-contact `stampScripted(...)` in processInput's `!s.started` branch — and suppresses every
later dab via the two `!stampMode` gates. That one dab reads the touch-down sample's pressure
(`s.pr = pressureOf(s, q.p)`, `s.sizePr = clamp(q.p)`), and later pen-pressure samples only
update `s.pr`/`s.sizePr` for dabs that never happen. Both levers (pen pressure, Render-tab
Pressure size via `solidPressureRadius`) therefore froze at the touch-down size.

## Fix

- `packages/efx-watercolor/src/playground/history.ts`:
  - `Step` gains a stable `id` (`nextId` counter); `begin()` now returns its id;
    `beginBoundary`/`swap` assign ids (the back step keeps `step.id`).
  - `isTop(id)`: is `id` the top applied step.
  - `restoreCurrent(layers)`: copy the top step's already-saved tiles from the atlas
    back into every framebuffer (both ping-pong halves), WITHOUT moving the stack —
    the saved tiles stay in the step so a later undo still restores the pre-step sheet.
    Returns the restored document rect (null for empty/boundary/no-saved-tiles).
- `packages/efx-watercolor/src/playground/Engine.ts`:
  - `ImpressionState` + `Stroke.impression`: origin snapshot taken at first contact
    (`recordImpressionOrigin`) — position, width factor, pigment pair, direction,
    azimuth, tilt, tip frame (heading/curvature), pre-stamp wet clock, and `peak`.
  - `growImpression(s, q)` on every real-pressure sample (`q.p >= 0`): when the
    clamped pressure is strictly above `peak`, the stroke's own history step is
    top (`strokeStepId` set by `beginStep`, reset in `scriptBegin`/`beginStep`,
    -1 when not recording), call `history.restoreCurrent` then re-stamp the single
    impression at the captured origin with the new peak (`restampImpression`).
  - `restampImpression` saves/restores live stroke state around the re-stamp so the
    recorded path continues untouched; resets bristle seed, discards a half-open
    layer, restores the pre-stamp wet clock, re-opens layer/level, and unions the
    restored rect into active/dirty/painted/everPainted. `impressionMode` reuses
    trace()'s stamp-mode predicate with a local `b` (keeps solidMarker.test.ts's
    closed surface-site count).
  - Brush/Spray untouched (not stamp mode: `tipOffset !== 0` → `growImpression`
    no-ops); mouse sentinel (`q.p < 0`) never grows; replay/bake opens the same
    per-stroke step and is deterministic (same pressure sequence → same re-stamps).
- `packages/efx-watercolor/src/playground/projectionPressureSize.test.ts`:
  15 tests — RED-first engine harness (real `radius`/`eachDab`, stubbed stamp/
  history), determinism, guardrails, History unit tests, source-law pins.

## Specialist Review

specialist_hint: typescript — review performed inline (typescript-expert pass over the diff).

Verdict: LOOKS_GOOD.

- `History.begin(): number` return is a safe widening — existing callers ignore the
  value; `beginBoundary`/`swap` keep ids coherent (`back` reuses `step.id`, so a
  stroke's remembered step identity survives undo/redo and re-becomes "top" exactly
  when re-applied).
- `isTop` uses optional chaining (`?.id === id`), typed `boolean` — correct for the
  empty stack.
- `restoreCurrent` mirrors `swap`'s tile math (same tx/ty/w/h and atlas offset
  derivation) — no drift in the copy arithmetic; it only ever writes to the sheet,
  never to the atlas, so undo's "saved tiles" invariant holds.
- Pitfall flagged pre-emptively and handled: re-stamp must not leave live stroke state
  polluted — `restampImpression` snapshots and restores in `try/finally` (finally even
  if a stamp throws), and `tipHeading` is replaced by a fresh object rather than
  mutated so the saved reference stays intact.
- Pitfall flagged: `s.levelRadiusPx` is frozen at stroke start and re-assigned after
  `beginLevel` (which would otherwise re-derive it at the new pressure); preserved.
- Pitfall flagged: re-stamping via `stampScripted` would stack wetness onto the reverted
  impression — `wetPeak`/`lastWet` are put back to the origin snapshot before the stamp.
- Minor watch item (not blocking): `impressionHistoryLayers()` duplicates the pool
  layout literal from `travel()` — if pools ever change, update both (test pins the
  current layout). `typeof stepId !== 'number'` guard is dead code in real engines but
  needed for the prototype-based test harness.

## Resolution

root_cause: >-
  Projection is stamp mode (tipOffset 0): trace() allows only ONE dab per stroke — the
  first-contact impression stamped in processInput's !s.started branch with the touch-down
  sample's pressure (s.pr / s.sizePr) — and the two !stampMode gates suppress every later
  dab. Later pen-pressure samples update s.pr/s.sizePr for dabs that never happen, so both
  levers (pen pressure and the Render-tab Pressure size row, which rides solidPressureRadius)
  froze at the touch-down size. Labelled hypothesis confirmed.
fix: >-
  History gains step ids, isTop(id), and restoreCurrent(layers) (copy the top step's saved
  tiles back to the sheet without moving the stack, retaining them for undo). Engine records
  an ImpressionState origin at first contact (recordImpressionOrigin); each real-pressure
  sample with a strictly higher clamped pressure, while the stroke's own step is top, reverts
  the previous impression and re-stamps the one dab at the origin at the new peak
  (growImpression → restampImpression, saving/restoring live stroke state, resetting bristle
  seed/layer/wet clock, unioning the restored rect into the sim's active sets). Mouse
  sentinel, non-top steps and Brush/Spray modes never re-stamp; replay/bake is deterministic.
verification: >-
  TDD RED first (11 failed / 4 passed). After the fix projectionPressureSize.test.ts 15/15;
  efx-watercolor full suite 71 files / 1778 passed / 8 skipped (0 failed); tsc --noEmit clean;
  tsup build success (dist rebuilt for the app). Guardrails pinned: Brush/Spray multi-dab
  unchanged, replay determinism, mouse sentinel, no-step/non-top no-op.
uat: >-
  APPROVED by the artist 2026-12-24 — live UAT: the pen-pressure ramp in Projection mode
  grows the impression (Pressure size row respected).
files_changed:
  - packages/efx-watercolor/src/playground/Engine.ts
  - packages/efx-watercolor/src/playground/history.ts
  - packages/efx-watercolor/src/playground/projectionPressureSize.test.ts
goal: find_and_fix
tdd: yes
cycles: 1 (investigation) + 1 (fix)
specialist_review: typescript (inline review) — LOOKS_GOOD
prevention: "why not caught: the tipOffset law test pinned only touch-down stamping/suppression count (one dab) and never asserted that the single impression responds to later pen pressure; guard: projectionPressureSize.test.ts pins pressure-ramp growth, ramp == full-pressure first contact, determinism, and Brush/Spray non-regression."

## Current Focus

- hypothesis: "CONFIRMED — Projection stamp mode (tipOffset 0): the stroke's ONE dab is the first-contact impression stamped with the touch-down pressure, and trace()'s two !stampMode gates suppress every later dab. Fixed via History.restoreCurrent + origin snapshot re-stamp at the rising pressure peak."
- next_action: "CLOSED — live UAT APPROVED by the artist 2026-12-24 (pen-pressure ramp in Projection mode grows the impression; Pressure size row respected). TDD RED→GREEN verified; package suite + tsc + build clean; changes committed."
